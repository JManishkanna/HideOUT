package com.hideout.auth;

import com.hideout.couple.CoupleDtos.CoupleSpaceResponse;
import com.hideout.user.UserDtos.UserProfileResponse;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank(message = "Display name is required.")
            @Size(min = 2, max = 80, message = "Display name must be between 2 and 80 characters.")
            String displayName,

            @NotBlank(message = "Email is required.")
            @Email(message = "Please enter a valid email address.")
            @Size(max = 255)
            String email,

            @NotBlank(message = "Password is required.")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters long.")
            String password,

            @Size(max = 100)
            String spaceName,

            @Size(max = 64)
            String timezone,

            String inviteToken,

            @Size(max = 120)
            String deviceName
    ) {
        public RegisterRequest {
            displayName = displayName != null ? displayName.trim() : null;
            email = email != null ? email.trim().toLowerCase() : null;
            spaceName = spaceName != null ? spaceName.trim() : null;
            inviteToken = inviteToken != null ? inviteToken.trim() : null;
        }
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required.")
            @Email(message = "Please enter a valid email address.")
            String email,

            @NotBlank(message = "Password is required.")
            String password,

            @Size(max = 120)
            String deviceName
    ) {
        public LoginRequest {
            email = email != null ? email.trim().toLowerCase() : null;
        }
    }

    public record RefreshRequest(
            String refreshToken
    ) {
    }

    public record ForgotPasswordRequest(
            @NotBlank(message = "Email is required.")
            @Email(message = "Please enter a valid email address.")
            String email
    ) {
        public ForgotPasswordRequest {
            email = email != null ? email.trim().toLowerCase() : null;
        }
    }

    public record ResetPasswordRequest(
            @NotBlank(message = "Reset token is required.")
            String token,

            @NotBlank(message = "New password is required.")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters long.")
            String newPassword
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required.")
            String currentPassword,

            @NotBlank(message = "New password is required.")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters long.")
            String newPassword
    ) {
    }

    public record SessionResponse(
            UUID id,
            String deviceName,
            String ipAddress,
            Instant lastUsedAt,
            Instant expiresAt,
            Instant createdAt,
            boolean current
    ) {
    }

    public record AuthPayload(
            String accessToken,
            long expiresInSeconds,
            UserProfileResponse user,
            CoupleSpaceResponse couple,
            String refreshToken
    ) {
    }

    public record IssuedAuthResult(
            AuthPayload payload,
            String rawRefreshToken
    ) {
    }
}
