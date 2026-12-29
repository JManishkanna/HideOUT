package com.hideout.game;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GameRepository extends JpaRepository<CoupleGame, UUID> {
    List<CoupleGame> findAllByCoupleIdOrderByCreatedAtDesc(UUID coupleId);
    Optional<CoupleGame> findByIdAndCoupleId(UUID id, UUID coupleId);
}
