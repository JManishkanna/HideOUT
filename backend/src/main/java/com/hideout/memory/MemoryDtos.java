package com.hideout.memory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class MemoryDtos {
    private MemoryDtos() {}

    public record CreateMemoryRequest(
            @NotBlank @Size(max = 120) String title,
            @Size(max = 10000) String content
    ) {}

    public record MemoryResponse(
            UUID id,
            String title,
            String content,
            String memoryType,
            String mediaUrl,
            Instant createdAt
    ) {}
}
