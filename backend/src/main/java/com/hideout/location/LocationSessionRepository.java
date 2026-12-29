package com.hideout.location;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LocationSessionRepository extends JpaRepository<LocationSession, UUID> {

    @Query("SELECT s FROM LocationSession s JOIN FETCH s.user WHERE s.coupleId = :coupleId AND s.status = 'ACTIVE' AND s.expiresAt > :now ORDER BY s.createdAt ASC")
    List<LocationSession> findActiveByCoupleId(@Param("coupleId") UUID coupleId, @Param("now") Instant now);

    @Query("SELECT s FROM LocationSession s JOIN FETCH s.user WHERE s.id = :id AND s.coupleId = :coupleId")
    Optional<LocationSession> findByIdAndCoupleId(@Param("id") UUID id, @Param("coupleId") UUID coupleId);

    @Query("SELECT s FROM LocationSession s WHERE s.user.id = :userId AND s.status = 'ACTIVE' AND s.expiresAt > :now")
    Optional<LocationSession> findActiveByUserId(@Param("userId") UUID userId, @Param("now") Instant now);
}
