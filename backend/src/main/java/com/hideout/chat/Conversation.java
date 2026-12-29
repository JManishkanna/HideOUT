package com.hideout.chat;

import com.hideout.common.BaseEntity;
import com.hideout.couple.Couple;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "conversations")
public class Conversation extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false, unique = true)
    private Couple couple;

    @Column(name = "disappearing_seconds", nullable = false)
    private int disappearingSeconds = 0;

    @Column(name = "wallpaper_preset", nullable = false, length = 64)
    private String wallpaperPreset = "none";

    @Column(name = "wallpaper_custom_url")
    private String wallpaperCustomUrl;

    @Column(name = "wallpaper_dim", nullable = false)
    private int wallpaperDim = 35;

    public Couple getCouple() {
        return couple;
    }

    public void setCouple(Couple couple) {
        this.couple = couple;
    }

    public int getDisappearingSeconds() {
        return disappearingSeconds;
    }

    public void setDisappearingSeconds(int disappearingSeconds) {
        this.disappearingSeconds = disappearingSeconds;
    }

    public String getWallpaperPreset() {
        return wallpaperPreset;
    }

    public void setWallpaperPreset(String wallpaperPreset) {
        this.wallpaperPreset = wallpaperPreset;
    }

    public String getWallpaperCustomUrl() {
        return wallpaperCustomUrl;
    }

    public void setWallpaperCustomUrl(String wallpaperCustomUrl) {
        this.wallpaperCustomUrl = wallpaperCustomUrl;
    }

    public int getWallpaperDim() {
        return wallpaperDim;
    }

    public void setWallpaperDim(int wallpaperDim) {
        this.wallpaperDim = wallpaperDim;
    }
}
