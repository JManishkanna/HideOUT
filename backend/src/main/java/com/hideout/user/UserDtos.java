package com.hideout.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class UserDtos {

    private UserDtos() {
    }

    public record UserProfileResponse(
            UUID id,
            String email,
            String displayName,
            String bio,
            String avatarUrl,
            String timezone,
            boolean emailVerified,
            Instant lastActiveAt,
            Instant createdAt,
            PrivacyResponse privacy
    ) {
    }

    public record UpdateProfileRequest(
            @NotBlank(message = "Display name is required.")
            @Size(min = 2, max = 80, message = "Display name must be between 2 and 80 characters.")
            String displayName,

            @Size(max = 320, message = "Bio cannot exceed 320 characters.")
            String bio,

            @Size(max = 512, message = "Avatar URL is too long.")
            String avatarUrl,

            @Size(max = 64, message = "Timezone is too long.")
            String timezone
    ) {
    }

    public record PrivacyResponse(
            boolean showOnlineStatus,
            boolean showLastActive,
            boolean showReadReceipts,
            boolean showTypingIndicator,
            boolean allowMoodSharing,
            boolean locationSharingOptIn
    ) {
    }

    public record UpdatePrivacyRequest(
            boolean showOnlineStatus,
            boolean showLastActive,
            boolean showReadReceipts,
            boolean showTypingIndicator,
            boolean allowMoodSharing,
            boolean locationSharingOptIn
    ) {
    }

    public record DeleteAccountRequest(
            @NotBlank(message = "Current password is required to delete your account.")
            String currentPassword
    ) {
    }
}
