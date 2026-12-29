package com.hideout.couple;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CoupleMemberRepository extends JpaRepository<CoupleMember, UUID> {

    @Query("SELECT cm FROM CoupleMember cm JOIN FETCH cm.couple WHERE cm.user.id = :userId AND cm.status = :status")
    Optional<CoupleMember> findFirstByUserIdAndStatus(@Param("userId") UUID userId, @Param("status") CoupleMemberStatus status);

    @Query("SELECT cm FROM CoupleMember cm JOIN FETCH cm.couple WHERE cm.couple.id = :coupleId AND cm.user.id = :userId AND cm.status = :status")
    Optional<CoupleMember> findByCoupleIdAndUserIdAndStatus(
            @Param("coupleId") UUID coupleId,
            @Param("userId") UUID userId,
            @Param("status") CoupleMemberStatus status
    );

    @Query("SELECT cm FROM CoupleMember cm JOIN FETCH cm.user WHERE cm.couple.id = :coupleId AND cm.status = :status ORDER BY cm.joinedAt ASC")
    List<CoupleMember> findAllByCoupleIdAndStatus(@Param("coupleId") UUID coupleId, @Param("status") CoupleMemberStatus status);

    long countByCoupleIdAndStatus(UUID coupleId, CoupleMemberStatus status);
}
