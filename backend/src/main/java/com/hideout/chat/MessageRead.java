package com.hideout.chat;

import com.hideout.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "message_reads")
public class MessageRead extends BaseEntity {

    @Column(name = "message_id", nullable = false)
    private UUID messageId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "read_at", nullable = false)
    private Instant readAt;

    public MessageRead() {
    }

    public MessageRead(UUID messageId, UUID userId, Instant readAt) {
        this.messageId = messageId;
        this.userId = userId;
        this.readAt = readAt;
    }

    public UUID getMessageId() {
        return messageId;
    }

    public UUID getUserId() {
        return userId;
    }

    public Instant getReadAt() {
        return readAt;
    }
}
