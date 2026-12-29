package com.hideout.location;

import com.hideout.common.ApiException;
import com.hideout.couple.CoupleMember;
import com.hideout.couple.CoupleMemberRepository;
import com.hideout.couple.CoupleMemberStatus;
import com.hideout.location.LocationDtos.PinRequest;
import com.hideout.location.LocationDtos.SessionResponse;
import com.hideout.location.LocationDtos.StartRequest;
import com.hideout.location.LocationDtos.UpdateRequest;
import com.hideout.security.CoupleAuthorizationService;
import com.hideout.user.PrivacySettingsRepository;
import com.hideout.user.User;
import com.hideout.user.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LocationService {

    private static final String[] ALLOWED_EMOJIS = {"❤️", "💛", "💚", "💙", "💜", "🧡", "📍", "🏠", "🌙", "⭐", "🐻", "🐱", "🐶", "🌷", "✨"};

    private final CoupleAuthorizationService authService;
    private final CoupleMemberRepository memberRepository;
    private final LocationSessionRepository sessionRepository;
    private final PrivacySettingsRepository privacySettingsRepository;
    private final UserRepository userRepository;

    public LocationService(
            CoupleAuthorizationService authService,
            CoupleMemberRepository memberRepository,
            LocationSessionRepository sessionRepository,
            PrivacySettingsRepository privacySettingsRepository,
            UserRepository userRepository
    ) {
        this.authService = authService;
        this.memberRepository = memberRepository;
        this.sessionRepository = sessionRepository;
        this.privacySettingsRepository = privacySettingsRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public List<SessionResponse> getActiveSessions(UUID userId) {
        CoupleMember member = requirePairedMembership(userId);
        Instant now = Instant.now();
        return sessionRepository.findActiveByCoupleId(member.getCouple().getId(), now)
                .stream().filter(session -> {
                    if (hasSharingOptIn(session.getUser().getId())) return true;
                    session.setStatus("STOPPED");
                    session.setStoppedAt(now);
                    sessionRepository.save(session);
                    return false;
                }).map(this::response).toList();
    }

    @Transactional
    public SessionResponse start(UUID userId, StartRequest request) {
        CoupleMember member = requirePairedMembership(userId);
        requireSharingOptIn(userId);
        Instant now = Instant.now();
        sessionRepository.findActiveByUserId(userId, now).ifPresent(existing -> {
            existing.setStatus("STOPPED");
            existing.setStoppedAt(now);
            sessionRepository.save(existing);
        });
        String emoji = request.pinEmoji() == null || request.pinEmoji().isBlank() ? "❤️" : request.pinEmoji();
        validateEmoji(emoji);
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User not found."));
        LocationSession session = new LocationSession();
        session.setCoupleId(member.getCouple().getId());
        session.setUser(user);
        session.setStatus("ACTIVE");
        session.setPinEmoji(emoji);
        session.setDurationMinutes(request.durationMinutes());
        session.setExpiresAt(now.plus(request.durationMinutes(), ChronoUnit.MINUTES));
        return response(sessionRepository.save(session));
    }

    @Transactional
    public SessionResponse updateLocation(UUID userId, UUID sessionId, UpdateRequest request) {
        LocationSession session = requireOwnedActiveSession(userId, sessionId);
        session.setLatitude(request.latitude());
        session.setLongitude(request.longitude());
        session.setAccuracy(request.accuracy());
        session.setLastUpdatedAt(Instant.now());
        return response(sessionRepository.save(session));
    }

    @Transactional
    public SessionResponse updatePin(UUID userId, UUID sessionId, PinRequest request) {
        LocationSession session = requireOwnedActiveSession(userId, sessionId);
        validateEmoji(request.pinEmoji());
        session.setPinEmoji(request.pinEmoji());
        return response(sessionRepository.save(session));
    }

    @Transactional
    public void stop(UUID userId, UUID sessionId) {
        CoupleMember member = authService.requireActiveMembership(userId);
        LocationSession session = sessionRepository.findByIdAndCoupleId(sessionId, member.getCouple().getId())
                .orElseThrow(() -> ApiException.notFound("LOCATION_SESSION_NOT_FOUND", "Location share not found."));
        if (!session.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("LOCATION_SESSION_OWNER_REQUIRED", "Only the person sharing location can stop this share.");
        }
        if ("ACTIVE".equals(session.getStatus())) {
            session.setStatus("STOPPED");
            session.setStoppedAt(Instant.now());
            sessionRepository.save(session);
        }
    }

    private LocationSession requireOwnedActiveSession(UUID userId, UUID sessionId) {
        CoupleMember member = authService.requireActiveMembership(userId);
        LocationSession session = sessionRepository.findByIdAndCoupleId(sessionId, member.getCouple().getId())
                .orElseThrow(() -> ApiException.notFound("LOCATION_SESSION_NOT_FOUND", "Location share not found."));
        if (!session.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("LOCATION_SESSION_OWNER_REQUIRED", "Only the person sharing location can update this share.");
        }
        if (!"ACTIVE".equals(session.getStatus()) || !session.getExpiresAt().isAfter(Instant.now())) {
            throw ApiException.conflict("LOCATION_SESSION_EXPIRED", "This location share has ended.");
        }
        requireSharingOptIn(userId);
        return session;
    }

    private void requireSharingOptIn(UUID userId) {
        if (!hasSharingOptIn(userId)) {
            throw ApiException.forbidden("LOCATION_SHARING_OPT_IN_REQUIRED",
                    "Enable location sharing consent in Privacy settings before sharing your location.");
        }
    }

    private boolean hasSharingOptIn(UUID userId) {
        return privacySettingsRepository.findByUserId(userId)
                .map(settings -> settings.isLocationSharingOptIn())
                .orElse(false);
    }

    private CoupleMember requirePairedMembership(UUID userId) {
        CoupleMember member = authService.requireActiveMembership(userId);
        if (memberRepository.countByCoupleIdAndStatus(member.getCouple().getId(), CoupleMemberStatus.ACTIVE) < 2) {
            throw ApiException.conflict("PARTNER_NOT_CONNECTED", "Live location is available after your partner joins your private space.");
        }
        return member;
    }

    private void validateEmoji(String emoji) {
        for (String allowed : ALLOWED_EMOJIS) {
            if (allowed.equals(emoji)) return;
        }
        throw ApiException.badRequest("INVALID_PIN_EMOJI", "Choose one of the available location pin emojis.");
    }

    private SessionResponse response(LocationSession session) {
        User user = session.getUser();
        return new SessionResponse(session.getId(), user.getId(), user.getDisplayName(),
                user.getAvatarUrl(), session.getStatus(), session.getPinEmoji(), session.getExpiresAt(),
                session.getLatitude(), session.getLongitude(), session.getAccuracy(), session.getLastUpdatedAt());
    }
}
