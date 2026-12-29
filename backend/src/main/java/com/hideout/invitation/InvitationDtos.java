package com.hideout.invitation;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class InvitationDtos {

    private InvitationDtos() {
    }

    public record CreateInvitationRequest(
            @Email(message = "Please enter a valid email address.")
            @Size(max = 255)
            String inviteeEmail,

            @Min(value = 1, message = "Expiration must be at least 1 hour.")
            @Max(value = 168, message = "Expiration cannot exceed 7 days (168 hours).")
            Integer expiresInHours
    ) {
        public CreateInvitationRequest {
            inviteeEmail = (inviteeEmail != null && !inviteeEmail.isBlank())
                    ? inviteeEmail.trim().toLowerCase()
                    : null;
        }
    }

    public record InvitationResponse(
            UUID id,
            String inviteeEmail,
            String tokenHint,
            InvitationStatus status,
            Instant expiresAt,
            Instant acceptedAt,
            Instant revokedAt,
            Instant createdAt
    ) {
    }

    public record CreatedInvitationResponse(
            InvitationResponse invitation,
            String token,
            String inviteUrl
    ) {
    }

    public record InvitationValidationResponse(
            boolean valid,
            String status,
            String spaceName,
            String inviterName,
            boolean emailRestricted,
            Instant expiresAt,
            String message
    ) {
    }

    public record AcceptInvitationRequest(
            @NotBlank(message = "Invitation token is required.")
            String token
    ) {
    }
}
