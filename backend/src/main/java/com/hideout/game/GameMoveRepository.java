package com.hideout.game;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GameMoveRepository extends JpaRepository<GameMove, UUID> {
    List<GameMove> findAllByGameIdOrderByCreatedAtAsc(UUID gameId);
}
