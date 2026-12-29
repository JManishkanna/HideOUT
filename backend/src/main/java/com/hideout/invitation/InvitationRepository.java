package com.hideout.invitation;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InvitationRepository extends JpaRepository<Invitation, UUID> {

    @Query("SELECT i FROM Invitation i JOIN FETCH i.couple JOIN FETCH i.createdByUser WHERE i.tokenHash = :tokenHash")
    Optional<Invitation> findByTokenHashWithDetails(@Param("tokenHash") String tokenHash);

    List<Invitation> findAllByCoupleIdOrderByCreatedAtDesc(UUID coupleId);

    List<Invitation> findAllByCoupleIdAndStatus(UUID coupleId, InvitationStatus status);

    Optional<Invitation> findByIdAndCoupleId(UUID id, UUID coupleId);
}
