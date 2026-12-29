-- Phase 3/5: Couple games and shared memories

CREATE TABLE couple_games (
    id          UUID PRIMARY KEY,
    couple_id   UUID        NOT NULL,
    created_by  UUID        NOT NULL,
    game_type   VARCHAR(32) NOT NULL,
    status      VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    state_json  TEXT,
    winner_id   UUID,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_cg_couple FOREIGN KEY (couple_id) REFERENCES couples (id) ON DELETE CASCADE,
    CONSTRAINT fk_cg_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_cg_winner FOREIGN KEY (winner_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE game_moves (
    id         UUID PRIMARY KEY,
    game_id    UUID        NOT NULL,
    user_id    UUID        NOT NULL,
    move_text  VARCHAR(128) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_gm_game FOREIGN KEY (game_id) REFERENCES couple_games (id) ON DELETE CASCADE,
    CONSTRAINT fk_gm_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_cg_couple ON couple_games (couple_id, created_at);
CREATE INDEX idx_gm_game ON game_moves (game_id, created_at);

CREATE TABLE shared_memories (
    id          UUID PRIMARY KEY,
    couple_id   UUID        NOT NULL,
    created_by  UUID        NOT NULL,
    title       VARCHAR(120) NOT NULL,
    content     TEXT,
    memory_type VARCHAR(32) NOT NULL DEFAULT 'NOTE',
    media_url   VARCHAR(512),
    memory_date DATE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_sm_couple FOREIGN KEY (couple_id) REFERENCES couples (id) ON DELETE CASCADE,
    CONSTRAINT fk_sm_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_sm_couple ON shared_memories (couple_id, created_at);
