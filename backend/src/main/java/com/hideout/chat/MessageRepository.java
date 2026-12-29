package com.hideout.chat;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MessageRepository extends JpaRepository<Message, UUID> {

    @Query("SELECT m FROM Message m JOIN FETCH m.sender WHERE m.conversation.id = :conversationId AND m.deletedAt IS NULL AND (m.expiresAt IS NULL OR m.expiresAt > :now) ORDER BY m.createdAt DESC")
    Page<Message> findActiveByConversationId(@Param("conversationId") UUID conversationId, @Param("now") Instant now, Pageable pageable);

    @Query("SELECT m FROM Message m JOIN FETCH m.sender WHERE m.conversation.id = :conversationId AND m.deletedAt IS NULL AND m.pinned = true AND (m.expiresAt IS NULL OR m.expiresAt > :now) ORDER BY m.createdAt DESC")
    List<Message> findPinnedByConversationId(@Param("conversationId") UUID conversationId, @Param("now") Instant now);

    @Query("SELECT m FROM Message m JOIN FETCH m.sender WHERE m.conversation.id = :conversationId AND m.deletedAt IS NULL AND (m.expiresAt IS NULL OR m.expiresAt > :now) AND LOWER(m.content) LIKE LOWER(CONCAT('%', :query, '%')) ORDER BY m.createdAt DESC")
    List<Message> searchActive(@Param("conversationId") UUID conversationId, @Param("query") String query, @Param("now") Instant now, Pageable pageable);

    @Query("SELECT m FROM Message m JOIN FETCH m.sender WHERE m.id = :id AND m.coupleId = :coupleId")
    Optional<Message> findByIdAndCoupleId(@Param("id") UUID id, @Param("coupleId") UUID coupleId);

    @Query("SELECT m FROM Message m WHERE m.conversation.id = :conversationId AND m.attachmentUrl = :attachmentUrl AND m.deletedAt IS NULL")
    Optional<Message> findByConversationIdAndAttachmentUrl(@Param("conversationId") UUID conversationId, @Param("attachmentUrl") String attachmentUrl);
}
