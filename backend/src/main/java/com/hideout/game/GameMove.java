package com.hideout.game;

import com.hideout.common.BaseEntity;
import com.hideout.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "game_moves")
public class GameMove extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id", nullable = false)
    private CoupleGame game;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "move_text", nullable = false, length = 128)
    private String moveText;

    public CoupleGame getGame() { return game; }
    public void setGame(CoupleGame game) { this.game = game; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getMoveText() { return moveText; }
    public void setMoveText(String moveText) { this.moveText = moveText; }
}
