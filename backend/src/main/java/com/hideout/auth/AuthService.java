package com.hideout.auth;

import com.hideout.auth.AuthDtos.AuthPayload;
import com.hideout.auth.AuthDtos.ChangePasswordRequest;
import com.hideout.auth.AuthDtos.IssuedAuthResult;
import com.hideout.auth.AuthDtos.LoginRequest;
import com.hideout.auth.AuthDtos.RegisterRequest;
import com.hideout.auth.AuthDtos.ResetPasswordRequest;
import com.hideout.auth.AuthDtos.SessionResponse;
import com.hideout.common.ApiException;
import com.hideout.common.AuditService;
import com.hideout.common.TokenHasher;
import com.hideout.config.AppProperties;
import com.hideout.couple.Couple;
import com.hideout.couple.CoupleDtos.CoupleSpaceResponse;
import com.hideout.couple.CoupleService;
import com.hideout.invitation.InvitationService;
import com.hideout.security.JwtService;
import com.hideout.user.PrivacySettings;
import com.hideout.user.PrivacySettingsRepository;
import com.hideout.user.User;
import com.hideout.user.UserDtos.UserProfileResponse;
import com.hideout.user.UserRepository;
import com.hideout.user.UserService;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PrivacySettingsRepository privacySettingsRepository;
    private final UserSessionRepository sessionRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final CoupleService coupleService;
    private final InvitationService invitationService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final AppProperties appProperties;

    public AuthService(
            UserRepository userRepository,
            PrivacySettingsRepository privacySettingsRepository,
            UserSessionRepository sessionRepository,
            PasswordResetTokenRepository resetTokenRepository,
            CoupleService coupleService,
            InvitationService invitationService,
            JwtService jwtService,
            PasswordEncoder passwordEncoder,
            AuditService auditService,
            AppProperties appProperties
    ) {
        this.userRepository = userRepository;
        this.privacySettingsRepository = privacySettingsRepository;
        this.sessionRepository = sessionRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.coupleService = coupleService;
        this.invitationService = invitationService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
        this.appProperties = appProperties;
    }

    @Transactional
    public IssuedAuthResult register(RegisterRequest request, HttpServletRequest httpRequest) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw ApiException.conflict("EMAIL_IN_USE", "An account with this email already exists.");
        }

        Instant now = Instant.now();
        User user = new User();
        user.setEmail(normalizedEmail);
        user.setDisplayName(request.displayName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setTimezone(resolveTimezone(request.timezone()));
        user.setLastActiveAt(now);
        user = userRepository.save(user);

        PrivacySettings privacy = privacySettingsRepository.save(new PrivacySettings(user.getId()));

        Couple couple;
        if (request.inviteToken() != null && !request.inviteToken().isBlank()) {
            // Atomically validate invitation, enforce 2-member max, and link user
            couple = invitationService.acceptInvitationForUser(user, request.inviteToken(), httpRequest);
        } else {
            // First user creates a new private couple space
            String spaceName = (request.spaceName() != null && !request.spaceName().isBlank())
                    ? request.spaceName().trim()
                    : user.getDisplayName() + "'s HideOUT";
            couple = coupleService.createSpaceForUser(user, spaceName, null, null, user.getTimezone(), httpRequest);
        }

        auditService.record(user.getId(), couple.getId(), "USER_REGISTERED", httpRequest,
                Map.of("viaInvitation", request.inviteToken() != null && !request.inviteToken().isBlank()));

        return issueNewSession(user, privacy, coupleService.buildCoupleResponse(couple, user.getId()),
                UUID.randomUUID(), request.deviceName(), httpRequest);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public IssuedAuthResult login(LoginRequest request, HttpServletRequest httpRequest) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail)
                .orElse(null);

        if (user == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            auditService.record(user != null ? user.getId() : null, null, "LOGIN_FAILED", httpRequest, Map.of());
            throw ApiException.unauthorized("INVALID_CREDENTIALS", "Email or password is incorrect.");
        }

        user.setLastActiveAt(Instant.now());
        userRepository.save(user);

        PrivacySettings privacy = privacySettingsRepository.findByUserId(user.getId())
                .orElseGet(() -> privacySettingsRepository.save(new PrivacySettings(user.getId())));
        CoupleSpaceResponse couple = coupleService.getMyCouple(user.getId()).orElse(null);

        auditService.record(user.getId(), couple != null ? couple.id() : null, "USER_LOGIN", httpRequest, Map.of());

        return issueNewSession(user, privacy, couple, UUID.randomUUID(), request.deviceName(), httpRequest);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public IssuedAuthResult refresh(String rawRefreshToken, HttpServletRequest httpRequest) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw ApiException.unauthorized("REFRESH_TOKEN_MISSING", "Refresh token is required.");
        }

        String hash = TokenHasher.sha256Hex(rawRefreshToken.trim());
        UserSession existing = sessionRepository.findByRefreshTokenHashWithUser(hash)
                .orElseThrow(() -> ApiException.unauthorized("REFRESH_TOKEN_INVALID", "Session is no longer valid."));

        Instant now = Instant.now();
        // Reuse detection: if an already-revoked/rotated token is presented, revoke the entire family
        if (existing.getRevokedAt() != null) {
            sessionRepository.revokeFamily(existing.getTokenFamilyId(), now);
            auditService.record(existing.getUser().getId(), null, "REFRESH_REUSE_DETECTED", httpRequest,
                    Map.of("sessionId", existing.getId().toString(), "familyId", existing.getTokenFamilyId().toString()));
            throw ApiException.unauthorized("SESSION_COMPROMISED", "Your session was invalidated for security. Please sign in again.");
        }

        if (existing.getExpiresAt().isBefore(now)) {
            existing.setRevokedAt(now);
            sessionRepository.save(existing);
            throw ApiException.unauthorized("REFRESH_TOKEN_EXPIRED", "Your session has expired. Please sign in again.");
        }

        User user = existing.getUser();
        if (user.getDeletedAt() != null) {
            existing.setRevokedAt(now);
            sessionRepository.save(existing);
            throw ApiException.unauthorized("ACCOUNT_DELETED", "This account is no longer active.");
        }

        user.setLastActiveAt(now);
        userRepository.save(user);

        PrivacySettings privacy = privacySettingsRepository.findByUserId(user.getId())
                .orElseGet(() -> privacySettingsRepository.save(new PrivacySettings(user.getId())));
        CoupleSpaceResponse couple = coupleService.getMyCouple(user.getId()).orElse(null);

        IssuedAuthResult rotated = issueNewSession(
                user,
                privacy,
                couple,
                existing.getTokenFamilyId(),
                existing.getDeviceName(),
                httpRequest
        );

        existing.setRevokedAt(now);
        existing.setLastUsedAt(now);
        sessionRepository.save(existing);

        return rotated;
    }

    @Transactional
    public void logout(String rawRefreshToken, UUID authenticatedUserId, HttpServletRequest httpRequest) {
        Instant now = Instant.now();
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            String hash = TokenHasher.sha256Hex(rawRefreshToken.trim());
            sessionRepository.findByRefreshTokenHashWithUser(hash).ifPresent(session -> {
                if (session.getRevokedAt() == null) {
                    session.setRevokedAt(now);
                    sessionRepository.save(session);
                }
                auditService.record(session.getUser().getId(), null, "USER_LOGOUT", httpRequest,
                        Map.of("sessionId", session.getId().toString()));
            });
        } else if (authenticatedUserId != null) {
            auditService.record(authenticatedUserId, null, "USER_LOGOUT", httpRequest, Map.of());
        }
    }

    @Transactional
    public void logoutAll(UUID userId, HttpServletRequest httpRequest) {
        int revoked = sessionRepository.revokeAllForUser(userId, Instant.now());
        auditService.record(userId, null, "USER_LOGOUT_ALL", httpRequest, Map.of("revokedCount", revoked));
    }

    @Transactional
    public Map<String, Object> forgotPassword(String email, HttpServletRequest httpRequest) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "If an account exists for that email, password reset instructions have been sent.");

        userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(email.trim().toLowerCase()).ifPresent(user -> {
            String rawToken = TokenHasher.generateOpaqueToken(32);
            PasswordResetToken resetToken = new PasswordResetToken();
            resetToken.setUser(user);
            resetToken.setTokenHash(TokenHasher.sha256Hex(rawToken));
            resetToken.setExpiresAt(Instant.now().plus(Duration.ofMinutes(appProperties.getPasswordReset().getTtlMinutes())));
            resetTokenRepository.save(resetToken);

            String resetUrl = appProperties.getFrontendUrl().replaceAll("/+$", "") + "/reset-password?token=" + rawToken;
            log.info("Password reset requested for user {}. Reset link (dev/no-SMTP fallback): {}", user.getId(), resetUrl);
            auditService.record(user.getId(), null, "PASSWORD_RESET_REQUESTED", httpRequest, Map.of());

            if (appProperties.getPasswordReset().isExposeTokenInResponse()) {
                response.put("devResetToken", rawToken);
            }
        });

        return response;
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request, HttpServletRequest httpRequest) {
        String hash = TokenHasher.sha256Hex(request.token().trim());
        PasswordResetToken resetToken = resetTokenRepository.findByTokenHashWithUser(hash)
                .orElseThrow(() -> ApiException.badRequest("INVALID_RESET_TOKEN", "This reset link is invalid or has expired."));

        Instant now = Instant.now();
        if (resetToken.getUsedAt() != null || resetToken.getExpiresAt().isBefore(now)) {
            throw ApiException.badRequest("INVALID_RESET_TOKEN", "This reset link is invalid or has expired.");
        }

        User user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        resetToken.setUsedAt(now);
        resetTokenRepository.save(resetToken);

        sessionRepository.revokeAllForUser(user.getId(), now);
        auditService.record(user.getId(), null, "PASSWORD_RESET_COMPLETED", httpRequest, Map.of());
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request, HttpServletRequest httpRequest) {
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User not found."));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw ApiException.unauthorized("INVALID_PASSWORD", "Current password is incorrect.");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw ApiException.badRequest("SAME_PASSWORD", "New password must be different from your current password.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        sessionRepository.revokeAllForUser(userId, Instant.now());
        auditService.record(userId, null, "PASSWORD_CHANGED", httpRequest, Map.of());
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> listActiveSessions(UUID userId, UUID currentSessionId) {
        return sessionRepository
                .findAllByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByLastUsedAtDesc(userId, Instant.now())
                .stream()
                .map(s -> new SessionResponse(
                        s.getId(),
                        s.getDeviceName() != null ? s.getDeviceName() : "Browser Session",
                        s.getIpAddress(),
                        s.getLastUsedAt(),
                        s.getExpiresAt(),
                        s.getCreatedAt(),
                        s.getId().equals(currentSessionId)
                ))
                .toList();
    }

    @Transactional
    public void revokeSession(UUID userId, UUID sessionId, HttpServletRequest httpRequest) {
        UserSession session = sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> ApiException.notFound("SESSION_NOT_FOUND", "Session not found."));
        session.setRevokedAt(Instant.now());
        sessionRepository.save(session);
        auditService.record(userId, null, "SESSION_REVOKED", httpRequest, Map.of("sessionId", sessionId.toString()));
    }

    private IssuedAuthResult issueNewSession(
            User user,
            PrivacySettings privacy,
            CoupleSpaceResponse couple,
            UUID tokenFamilyId,
            String deviceName,
            HttpServletRequest httpRequest
    ) {
        Instant now = Instant.now();
        String rawRefreshToken = TokenHasher.generateOpaqueToken(48);

        UserSession session = new UserSession();
        session.setUser(user);
        session.setTokenFamilyId(tokenFamilyId);
        session.setRefreshTokenHash(TokenHasher.sha256Hex(rawRefreshToken));
        session.setDeviceName(resolveDeviceName(deviceName, httpRequest));
        session.setUserAgent(httpRequest != null ? AuditService.truncate(httpRequest.getHeader("User-Agent"), 512) : null);
        session.setIpAddress(AuditService.extractClientIp(httpRequest));
        session.setLastUsedAt(now);
        session.setExpiresAt(now.plusSeconds(appProperties.getJwt().getRefreshExpirationSeconds()));
        session = sessionRepository.save(session);

        String accessToken = jwtService.generateAccessToken(
                user.getId(),
                user.getEmail(),
                user.getAccountRole(),
                session.getId()
        );
        UserProfileResponse profile = UserService.toProfileResponse(user, privacy);
        AuthPayload payload = new AuthPayload(
                accessToken,
                jwtService.getAccessExpirationSeconds(),
                profile,
                couple,
                rawRefreshToken
        );

        return new IssuedAuthResult(payload, rawRefreshToken);
    }

    private String resolveDeviceName(String candidate, HttpServletRequest request) {
        if (candidate != null && !candidate.isBlank()) {
            return AuditService.truncate(candidate.trim(), 120);
        }
        String ua = request != null ? request.getHeader("User-Agent") : null;
        if (ua == null || ua.isBlank()) {
            return "Web Session";
        }
        if (ua.contains("Mobile") || ua.contains("Android") || ua.contains("iPhone")) {
            return "Mobile Browser";
        }
        return "Desktop Browser";
    }

    private String resolveTimezone(String timezone) {
        if (timezone == null || timezone.isBlank()) {
            return "UTC";
        }
        try {
            return ZoneId.of(timezone.trim()).getId();
        } catch (Exception ex) {
            return "UTC";
        }
    }
}
