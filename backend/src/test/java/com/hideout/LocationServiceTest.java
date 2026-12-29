package com.hideout;

import com.hideout.common.ApiException;
import com.hideout.couple.Couple;
import com.hideout.couple.CoupleMember;
import com.hideout.couple.CoupleMemberRepository;
import com.hideout.couple.CoupleMemberStatus;
import com.hideout.location.LocationDtos.StartRequest;
import com.hideout.location.LocationDtos.SessionResponse;
import com.hideout.location.LocationSession;
import com.hideout.location.LocationSessionRepository;
import com.hideout.location.LocationService;
import com.hideout.security.CoupleAuthorizationService;
import com.hideout.user.PrivacySettings;
import com.hideout.user.PrivacySettingsRepository;
import com.hideout.user.User;
import com.hideout.user.UserRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LocationServiceTest {

    @Mock
    private CoupleAuthorizationService authService;
    @Mock
    private CoupleMemberRepository memberRepository;
    @Mock
    private LocationSessionRepository sessionRepository;
    @Mock
    private PrivacySettingsRepository privacySettingsRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private LocationService locationService;

    private final UUID userId = UUID.randomUUID();
    private final UUID coupleId = UUID.randomUUID();
    private Couple couple;

    @BeforeEach
    void setUp() {
        couple = new Couple();
        couple.setId(coupleId);
        CoupleMember member = new CoupleMember();
        member.setCouple(couple);
        when(authService.requireActiveMembership(userId)).thenReturn(member);
        when(memberRepository.countByCoupleIdAndStatus(coupleId, CoupleMemberStatus.ACTIVE)).thenReturn(2L);
    }

    @Test
    void refusesToStartLocationSharingWithoutPrivacyConsent() {
        when(privacySettingsRepository.findByUserId(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> locationService.start(userId, new StartRequest(30, "❤️")))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Enable location sharing consent");

        verifyNoInteractions(sessionRepository);
    }

    @Test
    void startsOnlyAnExplicitTimeLimitedShareAfterConsent() {
        PrivacySettings settings = new PrivacySettings(userId);
        settings.setLocationSharingOptIn(true);
        when(privacySettingsRepository.findByUserId(userId)).thenReturn(Optional.of(settings));
        when(sessionRepository.findActiveByUserId(any(), any())).thenReturn(Optional.empty());
        User user = new User();
        user.setId(userId);
        user.setDisplayName("Alex");
        when(userRepository.findByIdAndDeletedAtIsNull(userId)).thenReturn(Optional.of(user));
        when(sessionRepository.save(any(LocationSession.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Instant beforeStart = Instant.now();
        SessionResponse response = locationService.start(userId, new StartRequest(30, "🌙"));
        Instant afterStart = Instant.now();
        ArgumentCaptor<LocationSession> saved = ArgumentCaptor.forClass(LocationSession.class);
        verify(sessionRepository).save(saved.capture());

        assertThat(response.pinEmoji()).isEqualTo("🌙");
        assertThat(response.latitude()).isNull();
        assertThat(saved.getValue().getStatus()).isEqualTo("ACTIVE");
        assertThat(saved.getValue().getExpiresAt()).isBetween(
                beforeStart.plus(Duration.ofMinutes(30)),
                afterStart.plus(Duration.ofMinutes(30)));
    }
}
