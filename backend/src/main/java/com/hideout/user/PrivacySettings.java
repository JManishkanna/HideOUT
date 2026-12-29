package com.hideout.user;

import com.hideout.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "privacy_settings")
public class PrivacySettings extends BaseEntity {

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "show_online_status", nullable = false)
    private boolean showOnlineStatus = true;

    @Column(name = "show_last_active", nullable = false)
    private boolean showLastActive = true;

    @Column(name = "show_read_receipts", nullable = false)
    private boolean showReadReceipts = true;

    @Column(name = "show_typing_indicator", nullable = false)
    private boolean showTypingIndicator = true;

    @Column(name = "allow_mood_sharing", nullable = false)
    private boolean allowMoodSharing = true;

    @Column(name = "location_sharing_optin", nullable = false)
    private boolean locationSharingOptIn = false;

    public PrivacySettings() {
    }

    public PrivacySettings(UUID userId) {
        this.userId = userId;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public boolean isShowOnlineStatus() {
        return showOnlineStatus;
    }

    public void setShowOnlineStatus(boolean showOnlineStatus) {
        this.showOnlineStatus = showOnlineStatus;
    }

    public boolean isShowLastActive() {
        return showLastActive;
    }

    public void setShowLastActive(boolean showLastActive) {
        this.showLastActive = showLastActive;
    }

    public boolean isShowReadReceipts() {
        return showReadReceipts;
    }

    public void setShowReadReceipts(boolean showReadReceipts) {
        this.showReadReceipts = showReadReceipts;
    }

    public boolean isShowTypingIndicator() {
        return showTypingIndicator;
    }

    public void setShowTypingIndicator(boolean showTypingIndicator) {
        this.showTypingIndicator = showTypingIndicator;
    }

    public boolean isAllowMoodSharing() {
        return allowMoodSharing;
    }

    public void setAllowMoodSharing(boolean allowMoodSharing) {
        this.allowMoodSharing = allowMoodSharing;
    }

    public boolean isLocationSharingOptIn() {
        return locationSharingOptIn;
    }

    public void setLocationSharingOptIn(boolean locationSharingOptIn) {
        this.locationSharingOptIn = locationSharingOptIn;
    }
}
