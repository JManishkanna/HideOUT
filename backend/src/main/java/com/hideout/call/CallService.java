package com.hideout.call;

import com.hideout.call.CallDtos.CallResponse;
import com.hideout.call.CallDtos.CallType;
import com.hideout.call.CallDtos.IceServerResponse;
import com.hideout.call.CallDtos.SignalRequest;
import com.hideout.call.CallDtos.SignalResponse;
import com.hideout.call.CallDtos.StartRequest;
import com.hideout.common.ApiException;
import com.hideout.config.AppProperties;
import com.hideout.couple.CoupleMember;
import com.hideout.couple.CoupleMemberRepository;
import com.hideout.couple.CoupleMemberStatus;
import com.hideout.security.CoupleAuthorizationService;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Service;

@Service
public class CallService {

    private static final Duration RING_TIMEOUT = Duration.ofSeconds(60);
    private static final Duration HEARTBEAT_TIMEOUT = Duration.ofSeconds(35);
    private static final Duration TERMINAL_RETENTION = Duration.ofMinutes(2);
    private static final int MAX_PENDING_SIGNALS = 256;

    private final CoupleAuthorizationService authService;
    private final CoupleMemberRepository memberRepository;
    private final AppProperties.Call callProperties;
    private final Map<UUID, ActiveCall> calls = new ConcurrentHashMap<>();
    private final Map<UUID, UUID> activeCallByCouple = new ConcurrentHashMap<>();

    public CallService(
            CoupleAuthorizationService authService,
            CoupleMemberRepository memberRepository,
            AppProperties appProperties
    ) {
        this.authService = authService;
        this.memberRepository = memberRepository;
        this.callProperties = appProperties.getCall();
    }

    public synchronized List<IceServerResponse> getIceServers(UUID userId) {
        requirePairedMembers(userId);
        List<IceServerResponse> servers = new ArrayList<>();
        servers.add(new IceServerResponse(List.of("stun:stun.cloudflare.com:3478"), null, null));
        if (callProperties.getTurnUrls() != null && !callProperties.getTurnUrls().isBlank()
                && callProperties.getTurnSharedSecret() != null
                && !callProperties.getTurnSharedSecret().isBlank()) {
            List<String> turnUrls = List.of(callProperties.getTurnUrls().split(",")).stream()
                    .map(String::trim).filter(value -> !value.isEmpty()).toList();
            if (!turnUrls.isEmpty()) {
                String username = Instant.now().plus(Duration.ofHours(1)).getEpochSecond() + ":" + UUID.randomUUID();
                servers.add(new IceServerResponse(turnUrls, username, createTurnCredential(username)));
            }
        }
        return servers;
    }

    private String createTurnCredential(String username) {
        String secret = callProperties.getTurnSharedSecret();
        try {
            Mac hmac = Mac.getInstance("HmacSHA1");
            hmac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA1"));
            return Base64.getEncoder().encodeToString(hmac.doFinal(username.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Could not create temporary TURN credentials.", ex);
        }
    }

    public synchronized CallResponse start(UUID callerId, StartRequest request) {
        CoupleMember caller = requirePairedMembers(callerId);
        Instant now = Instant.now();
        expireCalls(now);
        UUID coupleId = caller.getCouple().getId();
        UUID activeCallId = activeCallByCouple.get(coupleId);
        if (activeCallId != null) {
            throw ApiException.conflict("CALL_ALREADY_ACTIVE", "There is already a call in progress in this HideOUT.");
        }

        List<CoupleMember> members = memberRepository.findAllByCoupleIdAndStatus(coupleId, CoupleMemberStatus.ACTIVE);
        CoupleMember callee = members.stream()
                .filter(member -> !member.getUser().getId().equals(callerId))
                .findFirst()
                .orElseThrow(() -> ApiException.conflict("PARTNER_NOT_CONNECTED", "Your partner is not connected."));

        ActiveCall call = new ActiveCall(UUID.randomUUID(), coupleId, caller, callee, request.callType(), now);
        call.heartbeats.put(callerId, now);
        calls.put(call.id, call);
        activeCallByCouple.put(coupleId, call.id);
        return response(call);
    }

    public synchronized List<CallResponse> getIncomingCalls(UUID userId) {
        CoupleMember member = requirePairedMembers(userId);
        expireCalls(Instant.now());
        return calls.values().stream()
                .filter(call -> call.coupleId.equals(member.getCouple().getId())
                        && call.callee.getUser().getId().equals(userId)
                        && "RINGING".equals(call.status))
                .map(this::response)
                .toList();
    }

    public synchronized CallResponse getCall(UUID userId, UUID callId) {
        ActiveCall call = requireParticipant(userId, callId);
        expireCalls(Instant.now());
        return response(call);
    }

    public synchronized CallResponse accept(UUID userId, UUID callId) {
        ActiveCall call = requireParticipant(userId, callId);
        if (!call.callee.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("CALL_RECIPIENT_REQUIRED", "Only the person receiving this call can accept it.");
        }
        if (!"RINGING".equals(call.status)) {
            throw ApiException.conflict("CALL_NOT_RINGING", "This call is no longer waiting for an answer.");
        }
        Instant now = Instant.now();
        if (Duration.between(call.createdAt, now).compareTo(RING_TIMEOUT) > 0) {
            finish(call, "MISSED", now);
            throw ApiException.conflict("CALL_EXPIRED", "This incoming call has expired.");
        }
        call.status = "ACTIVE";
        call.updatedAt = now;
        call.heartbeats.put(userId, now);
        return response(call);
    }

    public synchronized CallResponse decline(UUID userId, UUID callId) {
        ActiveCall call = requireParticipant(userId, callId);
        if (!call.callee.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("CALL_RECIPIENT_REQUIRED", "Only the person receiving this call can decline it.");
        }
        if ("RINGING".equals(call.status)) {
            finish(call, "DECLINED", Instant.now());
        }
        return response(call);
    }

    public synchronized CallResponse end(UUID userId, UUID callId) {
        ActiveCall call = requireParticipant(userId, callId);
        if ("RINGING".equals(call.status) || "ACTIVE".equals(call.status)) {
            finish(call, "ENDED", Instant.now());
        }
        return response(call);
    }

    public synchronized void heartbeat(UUID userId, UUID callId) {
        ActiveCall call = requireParticipant(userId, callId);
        if (!"RINGING".equals(call.status) && !"ACTIVE".equals(call.status)) {
            throw ApiException.conflict("CALL_NOT_ACTIVE", "This call has already ended.");
        }
        if ("RINGING".equals(call.status) && !call.caller.getUser().getId().equals(userId)) {
            throw ApiException.conflict("CALL_NOT_ACCEPTED", "Accept the call before joining its media session.");
        }
        Instant now = Instant.now();
        call.heartbeats.put(userId, now);
        call.updatedAt = now;
    }

    public synchronized void sendSignal(UUID userId, UUID callId, SignalRequest request) {
        ActiveCall call = requireParticipant(userId, callId);
        if (!"RINGING".equals(call.status) && !"ACTIVE".equals(call.status)) {
            throw ApiException.conflict("CALL_NOT_ACTIVE", "This call has already ended.");
        }
        UUID callerId = call.caller.getUser().getId();
        UUID calleeId = call.callee.getUser().getId();
        if ("OFFER".equals(request.kind())
                && (!callerId.equals(userId) || !"RINGING".equals(call.status))) {
            throw ApiException.forbidden("CALL_SIGNAL_NOT_ALLOWED", "Only the caller can send the initial offer.");
        }
        if ("ANSWER".equals(request.kind())
                && (!calleeId.equals(userId) || !"ACTIVE".equals(call.status))) {
            throw ApiException.forbidden("CALL_SIGNAL_NOT_ALLOWED", "Only the person who accepted can answer the offer.");
        }
        if (call.signals.size() >= MAX_PENDING_SIGNALS) {
            throw ApiException.conflict("CALL_SIGNAL_QUEUE_FULL", "Too many connection updates are pending. End and restart the call.");
        }
        UUID recipientId = callerId.equals(userId) ? calleeId : callerId;
        call.signals.add(new QueuedSignal(++call.lastSequence, userId, recipientId,
                request.kind(), request.payload(), Instant.now()));
    }

    public synchronized List<SignalResponse> getSignals(UUID userId, UUID callId, long after) {
        if (after < 0) {
            throw ApiException.badRequest("INVALID_SIGNAL_CURSOR", "Signal cursor must be non-negative.");
        }
        ActiveCall call = requireParticipant(userId, callId);
        expireCalls(Instant.now());
        return call.signals.stream()
                .filter(signal -> signal.recipientId.equals(userId) && signal.sequence > after)
                .sorted(Comparator.comparingLong(signal -> signal.sequence))
                .map(signal -> new SignalResponse(signal.sequence, signal.senderId,
                        signal.kind, signal.payload, signal.createdAt))
                .toList();
    }

    private CoupleMember requirePairedMembers(UUID userId) {
        CoupleMember member = authService.requireActiveMembership(userId);
        if (memberRepository.countByCoupleIdAndStatus(member.getCouple().getId(), CoupleMemberStatus.ACTIVE) < 2) {
            throw ApiException.conflict("PARTNER_NOT_CONNECTED", "Audio and video calls are available after your partner joins your private space.");
        }
        return member;
    }

    private ActiveCall requireParticipant(UUID userId, UUID callId) {
        CoupleMember membership = authService.requireActiveMembership(userId);
        ActiveCall call = calls.get(callId);
        if (call == null || !call.coupleId.equals(membership.getCouple().getId())
                || (!call.caller.getUser().getId().equals(userId) && !call.callee.getUser().getId().equals(userId))) {
            throw ApiException.notFound("CALL_NOT_FOUND", "Call not found.");
        }
        return call;
    }

    private void expireCalls(Instant now) {
        for (ActiveCall call : new ArrayList<>(calls.values())) {
            if ("RINGING".equals(call.status) && Duration.between(call.createdAt, now).compareTo(RING_TIMEOUT) > 0) {
                finish(call, "MISSED", now);
            } else if ("ACTIVE".equals(call.status)
                    && (heartbeatExpired(call, call.caller.getUser().getId(), now)
                    || heartbeatExpired(call, call.callee.getUser().getId(), now))) {
                finish(call, "DISCONNECTED", now);
            }
            if (call.endedAt != null && Duration.between(call.endedAt, now).compareTo(TERMINAL_RETENTION) > 0) {
                calls.remove(call.id);
            }
        }
    }

    private boolean heartbeatExpired(ActiveCall call, UUID userId, Instant now) {
        Instant lastHeartbeat = call.heartbeats.get(userId);
        return lastHeartbeat == null || Duration.between(lastHeartbeat, now).compareTo(HEARTBEAT_TIMEOUT) > 0;
    }

    private void finish(ActiveCall call, String status, Instant now) {
        call.status = status;
        call.updatedAt = now;
        call.endedAt = now;
        activeCallByCouple.remove(call.coupleId, call.id);
    }

    private CallResponse response(ActiveCall call) {
        return new CallResponse(call.id,
                call.caller.getUser().getId(), call.caller.getUser().getDisplayName(), call.caller.getUser().getAvatarUrl(),
                call.callee.getUser().getId(), call.callee.getUser().getDisplayName(), call.callee.getUser().getAvatarUrl(),
                call.callType, call.status, call.createdAt, call.updatedAt);
    }

    private static final class ActiveCall {
        private final UUID id;
        private final UUID coupleId;
        private final CoupleMember caller;
        private final CoupleMember callee;
        private final CallType callType;
        private final Instant createdAt;
        private final Map<UUID, Instant> heartbeats = new ConcurrentHashMap<>();
        private final List<QueuedSignal> signals = new ArrayList<>();
        private long lastSequence;
        private String status = "RINGING";
        private Instant updatedAt;
        private Instant endedAt;

        private ActiveCall(UUID id, UUID coupleId, CoupleMember caller, CoupleMember callee, CallType callType, Instant now) {
            this.id = id;
            this.coupleId = coupleId;
            this.caller = caller;
            this.callee = callee;
            this.callType = callType;
            this.createdAt = now;
            this.updatedAt = now;
        }
    }

    private record QueuedSignal(long sequence, UUID senderId, UUID recipientId, String kind, String payload, Instant createdAt) {
    }
}
