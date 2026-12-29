package com.hideout;

import com.hideout.call.CallDtos.CallResponse;
import com.hideout.call.CallDtos.CallType;
import com.hideout.call.CallDtos.SignalRequest;
import com.hideout.call.CallDtos.StartRequest;
import com.hideout.call.CallService;
import com.hideout.common.ApiException;
import com.hideout.config.AppProperties;
import com.hideout.couple.Couple;
import com.hideout.couple.CoupleMember;
import com.hideout.couple.CoupleMemberRepository;
import com.hideout.couple.CoupleMemberRole;
import com.hideout.couple.CoupleMemberStatus;
import com.hideout.security.CoupleAuthorizationService;
import com.hideout.user.User;
import java.util.List;
import java.util.UUID;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class CallServiceTest {

    @Mock
    private CoupleAuthorizationService authService;
    @Mock
    private CoupleMemberRepository memberRepository;

    private final UUID coupleId = UUID.randomUUID();
    private final UUID callerId = UUID.randomUUID();
    private final UUID calleeId = UUID.randomUUID();
    private CallService callService;
    private CoupleMember caller;
    private CoupleMember callee;

    @BeforeEach
    void setUp() {
        Couple couple = new Couple();
        couple.setId(coupleId);
        caller = member(couple, callerId, "Avery");
        callee = member(couple, calleeId, "Jordan");
        callService = new CallService(authService, memberRepository, new AppProperties());
        when(authService.requireActiveMembership(callerId)).thenReturn(caller);
        lenient().when(authService.requireActiveMembership(calleeId)).thenReturn(callee);
        when(memberRepository.countByCoupleIdAndStatus(coupleId, CoupleMemberStatus.ACTIVE)).thenReturn(2L);
        lenient().when(memberRepository.findAllByCoupleIdAndStatus(coupleId, CoupleMemberStatus.ACTIVE))
                .thenReturn(List.of(caller, callee));
    }

    @Test
    void routesOfferAndAnswerOnlyToTheOtherCoupleMember() {
        CallResponse started = callService.start(callerId, new StartRequest(CallType.VIDEO));
        callService.sendSignal(callerId, started.id(), new SignalRequest("OFFER", "{\"type\":\"offer\"}"));

        assertThat(callService.getSignals(calleeId, started.id(), 0).stream().map(signal -> signal.kind()).toList())
                .containsExactly("OFFER");
        assertThat(callService.getSignals(callerId, started.id(), 0)).isEmpty();

        callService.accept(calleeId, started.id());
        callService.sendSignal(calleeId, started.id(), new SignalRequest("ANSWER", "{\"type\":\"answer\"}"));

        assertThat(callService.getSignals(callerId, started.id(), 0).stream().map(signal -> signal.kind()).toList())
                .containsExactly("ANSWER");
    }

    @Test
    void onlyTheIncomingRecipientCanAccept() {
        CallResponse started = callService.start(callerId, new StartRequest(CallType.AUDIO));

        assertThatThrownBy(() -> callService.accept(callerId, started.id()))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Only the person receiving");
    }

    @Test
    void createsShortLivedTurnCredentialsWithoutExposingTheSharedSecret() throws Exception {
        String secret = "turn-server-shared-secret";
        AppProperties properties = new AppProperties();
        properties.getCall().setTurnUrls("turn:turn.example.test:3478, turns:turn.example.test:5349");
        properties.getCall().setTurnSharedSecret(secret);
        callService = new CallService(authService, memberRepository, properties);

        var servers = callService.getIceServers(callerId);

        assertThat(servers).hasSize(2);
        var turnServer = servers.get(1);
        assertThat(turnServer.urls()).containsExactly(
                "turn:turn.example.test:3478", "turns:turn.example.test:5349");
        assertThat(turnServer.username()).matches("\\d+:[0-9a-f-]{36}");
        assertThat(turnServer.credential()).isNotEqualTo(secret);

        Mac hmac = Mac.getInstance("HmacSHA1");
        hmac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA1"));
        String expectedCredential = Base64.getEncoder().encodeToString(
                hmac.doFinal(turnServer.username().getBytes(StandardCharsets.UTF_8)));
        assertThat(turnServer.credential()).isEqualTo(expectedCredential);
    }

    @Test
    void doesNotAdvertiseTurnRelayWithoutItsSharedSecret() {
        AppProperties properties = new AppProperties();
        properties.getCall().setTurnUrls("turn:turn.example.test:3478");
        callService = new CallService(authService, memberRepository, properties);

        assertThat(callService.getIceServers(callerId)).hasSize(1);
    }

    private CoupleMember member(Couple couple, UUID userId, String name) {
        User user = new User();
        user.setId(userId);
        user.setDisplayName(name);
        CoupleMember member = new CoupleMember();
        member.setCouple(couple);
        member.setUser(user);
        member.setMemberRole(CoupleMemberRole.OWNER);
        member.setStatus(CoupleMemberStatus.ACTIVE);
        return member;
    }
}
