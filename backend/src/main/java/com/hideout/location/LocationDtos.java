package com.hideout.location;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class LocationDtos {

    private LocationDtos() {
    }

    public record StartRequest(
            @Min(5) @Max(240) int durationMinutes,
            @Size(max = 16) String pinEmoji
    ) {
    }

    public record UpdateRequest(
            @NotNull @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
            @NotNull @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude,
            @DecimalMin("0.0") @DecimalMax("100000.0") Double accuracy
    ) {
    }

    public record PinRequest(
            @Size(min = 1, max = 16) String pinEmoji
    ) {
    }

    public record SessionResponse(
            UUID id,
            UUID userId,
            String displayName,
            String avatarUrl,
            String status,
            String pinEmoji,
            Instant expiresAt,
            Double latitude,
            Double longitude,
            Double accuracy,
            Instant lastUpdatedAt
    ) {
    }
}
