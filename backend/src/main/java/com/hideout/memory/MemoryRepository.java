package com.hideout.memory;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MemoryRepository extends JpaRepository<SharedMemory, UUID> {
    List<SharedMemory> findAllByCoupleIdOrderByCreatedAtDesc(UUID coupleId);
}
