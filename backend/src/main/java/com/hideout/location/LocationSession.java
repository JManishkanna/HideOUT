package com.hideout.location;

import com.hideout.common.BaseEntity;
import com.hideout.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "location_sessions")
public class LocationSession extends BaseEntity {

    @Column(name = "couple_id", nullable = false)
    private UUID coupleId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "status", nullable = false, length = 24)
    private String status = "ACTIVE";

    @Column(name = "pin_emoji", nullable = false, length = 16)
    private String pinEmoji = "❤️";

    @Column(name = "pin_color", nullable = false, length = 16)
    private String pinColor = "#C58C91";

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "stopped_at")
    private Instant stoppedAt;

    @Column(name = "last_latitude")
    private Double latitude;

    @Column(name = "last_longitude")
    private Double longitude;

    @Column(name = "last_accuracy")
    private Double accuracy;

    @Column(name = "last_updated_at")
    private Instant lastUpdatedAt;

    public UUID getCoupleId() { return coupleId; }
    public void setCoupleId(UUID coupleId) { this.coupleId = coupleId; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getPinEmoji() { return pinEmoji; }
    public void setPinEmoji(String pinEmoji) { this.pinEmoji = pinEmoji; }
    public String getPinColor() { return pinColor; }
    public void setPinColor(String pinColor) { this.pinColor = pinColor; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
    public Instant getStoppedAt() { return stoppedAt; }
    public void setStoppedAt(Instant stoppedAt) { this.stoppedAt = stoppedAt; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public Double getAccuracy() { return accuracy; }
    public void setAccuracy(Double accuracy) { this.accuracy = accuracy; }
    public Instant getLastUpdatedAt() { return lastUpdatedAt; }
    public void setLastUpdatedAt(Instant lastUpdatedAt) { this.lastUpdatedAt = lastUpdatedAt; }
}
