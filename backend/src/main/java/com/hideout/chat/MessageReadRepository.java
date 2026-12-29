package com.hideout.chat;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageReadRepository extends JpaRepository<MessageRead, UUID> {
    List<MessageRead> findAllByMessageIdIn(List<UUID> messageIds);

    Optional<MessageRead> findByMessageIdAndUserId(UUID messageId, UUID userId);
}
