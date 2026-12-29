package com.hideout.game;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class GameDtos {
    private GameDtos() {}

    public record CreateGameRequest(
            @NotBlank @Size(max = 32) String gameType
    ) {}

    public record MoveRequest(
            @NotBlank @Size(max = 128) String move
    ) {}

    public record GameResponse(
            UUID id,
            String gameType,
            String status,
            String stateJson,
            UUID winnerId,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
