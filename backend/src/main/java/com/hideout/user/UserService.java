package com.hideout.user;

import com.hideout.auth.UserSessionRepository;
import com.hideout.common.ApiException;
import com.hideout.common.AuditService;
import com.hideout.couple.Couple;
import com.hideout.couple.CoupleMember;
import com.hideout.couple.CoupleMemberRepository;
import com.hideout.couple.CoupleMemberStatus;
import com.hideout.couple.CoupleRepository;
import com.hideout.couple.CoupleStatus;
import com.hideout.user.UserDtos.PrivacyResponse;
import com.hideout.user.UserDtos.UpdatePrivacyRequest;
import com.hideout.user.UserDtos.UpdateProfileRequest;
import com.hideout.user.UserDtos.UserProfileResponse;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PrivacySettingsRepository privacySettingsRepository;
    private final CoupleMemberRepository coupleMemberRepository;
    private final CoupleRepository coupleRepository;
    private final UserSessionRepository sessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public UserService(
            UserRepository userRepository,
            PrivacySettingsRepository privacySettingsRepository,
            CoupleMemberRepository coupleMemberRepository,
            CoupleRepository coupleRepository,
            UserSessionRepository sessionRepository,
            PasswordEncoder passwordEncoder,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.privacySettingsRepository = privacySettingsRepository;
        this.coupleMemberRepository = coupleMemberRepository;
        this.coupleRepository = coupleRepository;
        this.sessionRepository = sessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public User getActiveUser(UUID userId) {
        return userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User account not found."));
    }

    @Transactional
    public PrivacySettings getOrCreatePrivacy(UUID userId) {
        return privacySettingsRepository.findByUserId(userId)
                .orElseGet(() -> privacySettingsRepository.save(new PrivacySettings(userId)));
    }

    @Transactional
    public UserProfileResponse getProfile(UUID userId) {
        User user = getActiveUser(userId);
        PrivacySettings privacy = getOrCreatePrivacy(userId);
        return toProfileResponse(user, privacy);
    }

    @Transactional
    public UserProfileResponse updateProfile(UUID userId, UpdateProfileRequest request, HttpServletRequest httpRequest) {
        User user = getActiveUser(userId);
        user.setDisplayName(request.displayName().trim());
        user.setBio(request.bio() != null && !request.bio().isBlank() ? request.bio().trim() : null);

        if (request.avatarUrl() != null && !request.avatarUrl().isBlank()) {
            String trimmed = request.avatarUrl().trim();
            validateSafeUrl(trimmed, userId);
            user.setAvatarUrl(trimmed);
        } else {
            user.setAvatarUrl(null);
        }

        if (request.timezone() != null && !request.timezone().isBlank()) {
            user.setTimezone(request.timezone().trim());
        }

        userRepository.save(user);
        auditService.record(userId, null, "PROFILE_UPDATED", httpRequest, Map.of());
        return toProfileResponse(user, getOrCreatePrivacy(userId));
    }

    @Transactional
    public UserProfileResponse updateAvatar(UUID userId, String avatarUrl, HttpServletRequest httpRequest) {
        User user = getActiveUser(userId);
        validateSafeUrl(avatarUrl, userId);
        user.setAvatarUrl(avatarUrl);
        userRepository.save(user);
        auditService.record(userId, null, "PROFILE_AVATAR_UPDATED", httpRequest, Map.of());
        return toProfileResponse(user, getOrCreatePrivacy(userId));
    }

    @Transactional(readOnly = true)
    public void requireAvatarAccess(UUID viewerId, UUID ownerId, String filename) {
        User owner = getActiveUser(ownerId);
        String expectedUrl = "/api/v1/users/" + ownerId + "/avatar/" + filename;
        if (!expectedUrl.equals(owner.getAvatarUrl())) {
            throw ApiException.notFound("AVATAR_NOT_FOUND", "Profile photo not found.");
        }
        if (viewerId.equals(ownerId)) {
            return;
        }

        CoupleMember viewerMembership = coupleMemberRepository
                .findFirstByUserIdAndStatus(viewerId, CoupleMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("AVATAR_NOT_FOUND", "Profile photo not found."));
        coupleMemberRepository.findByCoupleIdAndUserIdAndStatus(
                        viewerMembership.getCouple().getId(), ownerId, CoupleMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("AVATAR_NOT_FOUND", "Profile photo not found."));
    }

    @Transactional
    public PrivacyResponse getPrivacy(UUID userId) {
        return toPrivacyResponse(getOrCreatePrivacy(userId));
    }

    @Transactional
    public PrivacyResponse updatePrivacy(UUID userId, UpdatePrivacyRequest request, HttpServletRequest httpRequest) {
        PrivacySettings settings = getOrCreatePrivacy(userId);
        settings.setShowOnlineStatus(request.showOnlineStatus());
        settings.setShowLastActive(request.showLastActive());
        settings.setShowReadReceipts(request.showReadReceipts());
        settings.setShowTypingIndicator(request.showTypingIndicator());
        settings.setAllowMoodSharing(request.allowMoodSharing());
        settings.setLocationSharingOptIn(request.locationSharingOptIn());
        privacySettingsRepository.save(settings);
        auditService.record(userId, null, "PRIVACY_UPDATED", httpRequest, Map.of());
        return toPrivacyResponse(settings);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportUserData(UUID userId, HttpServletRequest httpRequest) {
        User user = getActiveUser(userId);
        PrivacySettings privacy = privacySettingsRepository.findByUserId(userId).orElse(null);

        Map<String, Object> export = new LinkedHashMap<>();
        export.put("exportedAt", Instant.now());
        export.put("application", "HideOUT-connect");
        export.put("profile", Map.of(
                "id", user.getId(),
                "email", user.getEmail(),
                "displayName", user.getDisplayName(),
                "bio", user.getBio() != null ? user.getBio() : "",
                "timezone", user.getTimezone(),
                "createdAt", user.getCreatedAt()
        ));
        if (privacy != null) {
            export.put("privacy", toPrivacyResponse(privacy));
        }

        coupleMemberRepository.findFirstByUserIdAndStatus(userId, CoupleMemberStatus.ACTIVE).ifPresent(member -> {
            Couple couple = member.getCouple();
            Map<String, Object> space = new LinkedHashMap<>();
            space.put("id", couple.getId());
            space.put("spaceName", couple.getSpaceName());
            space.put("role", member.getMemberRole());
            space.put("relationshipStartDate", couple.getRelationshipStartDate());
            space.put("anniversaryDate", couple.getAnniversaryDate());
            space.put("status", couple.getStatus());
            export.put("coupleSpace", space);
        });

        auditService.record(userId, null, "DATA_EXPORTED", httpRequest, Map.of());
        return export;
    }

    @Transactional
    public void deleteAccount(UUID userId, String currentPassword, HttpServletRequest httpRequest) {
        User user = getActiveUser(userId);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw ApiException.unauthorized("INVALID_PASSWORD", "Password confirmation failed.");
        }

        Instant now = Instant.now();
        sessionRepository.revokeAllForUser(userId, now);

        coupleMemberRepository.findFirstByUserIdAndStatus(userId, CoupleMemberStatus.ACTIVE).ifPresent(member -> {
            member.setStatus(CoupleMemberStatus.LEFT);
            member.setLeftAt(now);
            coupleMemberRepository.save(member);

            Couple couple = member.getCouple();
            long remaining = coupleMemberRepository.countByCoupleIdAndStatus(couple.getId(), CoupleMemberStatus.ACTIVE);
            if (remaining == 0) {
                couple.setStatus(CoupleStatus.ARCHIVED);
            } else {
                couple.setStatus(CoupleStatus.PENDING_PARTNER);
            }
            coupleRepository.save(couple);
        });

        // Soft-delete and anonymize PII so audit/FK invariants remain intact
        user.setEmail("deleted-" + userId + "@deleted.hideout.local");
        user.setDisplayName("Former Member");
        user.setBio(null);
        user.setAvatarUrl(null);
        user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setDeletedAt(now);
        userRepository.save(user);

        auditService.record(userId, null, "ACCOUNT_DELETED", httpRequest, Map.of());
    }

    private void validateSafeUrl(String rawUrl, UUID userId) {
        if (rawUrl != null && rawUrl.matches("^/api/v1/users/" + userId
                + "/avatar/[0-9a-fA-F\\-]{36}\\.(jpg|png|webp|gif)$")) {
            return;
        }
        try {
            URI uri = URI.create(rawUrl);
            String scheme = uri.getScheme();
            if (scheme == null || (!scheme.equalsIgnoreCase("https") && !scheme.equalsIgnoreCase("http"))) {
                throw ApiException.badRequest("INVALID_AVATAR_URL", "Avatar URL must start with http:// or https://.");
            }
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("INVALID_AVATAR_URL", "Avatar URL is not valid.");
        }
    }

    public static UserProfileResponse toProfileResponse(User user, PrivacySettings privacy) {
        return new UserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getBio(),
                user.getAvatarUrl(),
                user.getTimezone(),
                user.isEmailVerified(),
                user.getLastActiveAt(),
                user.getCreatedAt(),
                toPrivacyResponse(privacy)
        );
    }

    public static PrivacyResponse toPrivacyResponse(PrivacySettings s) {
        return new PrivacyResponse(
                s.isShowOnlineStatus(),
                s.isShowLastActive(),
                s.isShowReadReceipts(),
                s.isShowTypingIndicator(),
                s.isAllowMoodSharing(),
                s.isLocationSharingOptIn()
        );
    }
}
