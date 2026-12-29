package com.hideout.chat;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ChatDtos {

    private ChatDtos() {
    }

    public record SendMessageRequest(
            @Size(max = 4000, message = "Message cannot exceed 4000 characters.")
            String content,
            UUID replyToMessageId
    ) {
    }

    public record EditMessageRequest(
            @NotBlank(message = "Message content cannot be empty.")
            @Size(max = 4000, message = "Message cannot exceed 4000 characters.")
            String content
    ) {
    }

    public record ReactionRequest(
            @NotBlank(message = "Emoji is required.")
            @Size(max = 16)
            String emoji
    ) {
    }

    public record DisappearingRequest(
            @Min(0)
            @Max(2592000)
            int disappearingSeconds
    ) {
    }

    public record WallpaperRequest(
            @NotBlank(message = "Wallpaper preset is required.")
            @Size(max = 64)
            String wallpaperPreset,

            @Size(max = 3000000, message = "Custom wallpaper image is too large.")
            String wallpaperCustomUrl,

            @Min(0)
            @Max(85)
            int wallpaperDim
    ) {
    }

    public record ReactionResponse(
            UUID userId,
            String emoji
    ) {
    }

    public record ReplyPreview(
            UUID id,
            String senderName,
            String content,
            MessageType messageType
    ) {
    }

    public record MessageResponse(
            UUID id,
            UUID senderId,
            String senderName,
            String senderAvatarUrl,
            MessageType messageType,
            String content,
            String attachmentUrl,
            String attachmentName,
            String attachmentMime,
            boolean pinned,
            ReplyPreview replyTo,
            List<ReactionResponse> reactions,
            List<UUID> readByUserIds,
            Instant editedAt,
            Instant expiresAt,
            Instant createdAt
    ) {
    }

    public record ConversationResponse(
            UUID id,
            UUID coupleId,
            int disappearingSeconds,
            String wallpaperPreset,
            String wallpaperCustomUrl,
            int wallpaperDim,
            List<MessageResponse> pinnedMessages
    ) {
    }

    public record MessagePageResponse(
            List<MessageResponse> items,
            int page,
            int size,
            boolean hasMore
    ) {
    }

    public record ChatRealtimeEvent(
            String type,
            Object payload
    ) {
    }

    public record TypingPayload(
            boolean typing
    ) {
    }

    public record TypingEvent(
            UUID userId,
            String displayName,
            boolean typing,
            Instant at
    ) {
    }
}
