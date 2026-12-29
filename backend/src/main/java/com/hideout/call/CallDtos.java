package com.hideout.call;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CallDtos {

    private CallDtos() {
    }

    public enum CallType {
        AUDIO,
        VIDEO
    }

    public record StartRequest(@NotNull CallType callType) {
    }

    public record SignalRequest(
            @NotBlank @Pattern(regexp = "OFFER|ANSWER|ICE_CANDIDATE") String kind,
            @NotBlank @Size(max = 40000) String payload
    ) {
    }

    public record CallResponse(
            UUID id,
            UUID callerId,
            String callerName,
            String callerAvatarUrl,
            UUID calleeId,
            String calleeName,
            String calleeAvatarUrl,
            CallType callType,
            String status,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record SignalResponse(
            long sequence,
            UUID fromUserId,
            String kind,
            String payload,
            Instant createdAt
    ) {
    }

    public record IceServerResponse(List<String> urls, String username, String credential) {
    }
}
