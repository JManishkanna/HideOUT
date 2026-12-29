package com.hideout.couple;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class CoupleDtos {

    private CoupleDtos() {
    }

    public record CreateCoupleRequest(
            @NotBlank(message = "Space name is required.")
            @Size(min = 2, max = 100, message = "Space name must be between 2 and 100 characters.")
            String spaceName,
            LocalDate relationshipStartDate,
            LocalDate anniversaryDate,
            @Size(max = 64)
            String timezone
    ) {
    }

    public record UpdateCoupleRequest(
            @NotBlank(message = "Space name is required.")
            @Size(min = 2, max = 100, message = "Space name must be between 2 and 100 characters.")
            String spaceName,
            LocalDate relationshipStartDate,
            LocalDate anniversaryDate,
            @Size(max = 64)
            String timezone
    ) {
    }

    public record CoupleMemberResponse(
            UUID userId,
            String displayName,
            String bio,
            String avatarUrl,
            String timezone,
            CoupleMemberRole role,
            boolean isSelf,
            boolean online,
            boolean showLastActive,
            Instant lastActiveAt,
            Instant joinedAt
    ) {
    }

    public record CoupleSpaceResponse(
            UUID id,
            String spaceName,
            CoupleStatus status,
            LocalDate relationshipStartDate,
            LocalDate anniversaryDate,
            String timezone,
            int memberCount,
            int maxMembers,
            Long daysTogether,
            Long daysUntilAnniversary,
            LocalDate nextAnniversaryDate,
            List<CoupleMemberResponse> members,
            Instant createdAt
    ) {
    }
}
