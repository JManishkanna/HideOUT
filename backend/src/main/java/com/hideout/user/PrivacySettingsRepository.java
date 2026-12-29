package com.hideout.user;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PrivacySettingsRepository extends JpaRepository<PrivacySettings, UUID> {
    Optional<PrivacySettings> findByUserId(UUID userId);
}
