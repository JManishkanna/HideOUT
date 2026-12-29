package com.hideout.couple;

import com.hideout.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "couples")
public class Couple extends BaseEntity {

    @Column(name = "space_name", nullable = false, length = 100)
    private String spaceName = "Our HideOUT";

    @Column(name = "relationship_start_date")
    private LocalDate relationshipStartDate;

    @Column(name = "anniversary_date")
    private LocalDate anniversaryDate;

    @Column(name = "timezone", nullable = false, length = 64)
    private String timezone = "UTC";

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private CoupleStatus status = CoupleStatus.PENDING_PARTNER;

    @Column(name = "created_by_user_id", nullable = false)
    private UUID createdByUserId;

    public String getSpaceName() {
        return spaceName;
    }

    public void setSpaceName(String spaceName) {
        this.spaceName = spaceName;
    }

    public LocalDate getRelationshipStartDate() {
        return relationshipStartDate;
    }

    public void setRelationshipStartDate(LocalDate relationshipStartDate) {
        this.relationshipStartDate = relationshipStartDate;
    }

    public LocalDate getAnniversaryDate() {
        return anniversaryDate;
    }

    public void setAnniversaryDate(LocalDate anniversaryDate) {
        this.anniversaryDate = anniversaryDate;
    }

    public String getTimezone() {
        return timezone;
    }

    public void setTimezone(String timezone) {
        this.timezone = timezone;
    }

    public CoupleStatus getStatus() {
        return status;
    }

    public void setStatus(CoupleStatus status) {
        this.status = status;
    }

    public UUID getCreatedByUserId() {
        return createdByUserId;
    }

    public void setCreatedByUserId(UUID createdByUserId) {
        this.createdByUserId = createdByUserId;
    }
}
