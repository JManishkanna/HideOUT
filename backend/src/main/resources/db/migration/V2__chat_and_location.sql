-- HideOUT-connect Phase 2/4 Schema: Private Chat & Consent-Based Live Location
-- Compatible with PostgreSQL 16 and H2 MODE=PostgreSQL.

CREATE TABLE conversations (
    id                   UUID PRIMARY KEY,
    couple_id            UUID         NOT NULL UNIQUE,
    disappearing_seconds INTEGER      NOT NULL DEFAULT 0,
    wallpaper_preset     VARCHAR(64)  NOT NULL DEFAULT 'none',
    wallpaper_custom_url TEXT,
    wallpaper_dim        INTEGER      NOT NULL DEFAULT 35,
    created_at           TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at           TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_conv_couple FOREIGN KEY (couple_id) REFERENCES couples (id) ON DELETE CASCADE
);

CREATE TABLE messages (
    id                  UUID PRIMARY KEY,
    conversation_id     UUID        NOT NULL,
    couple_id           UUID        NOT NULL,
    sender_id           UUID        NOT NULL,
    reply_to_message_id UUID,
    message_type        VARCHAR(24) NOT NULL DEFAULT 'TEXT',
    content             TEXT,
    attachment_url      VARCHAR(512),
    attachment_name     VARCHAR(255),
    attachment_mime     VARCHAR(120),
    pinned              BOOLEAN     NOT NULL DEFAULT FALSE,
    edited_at           TIMESTAMP WITH TIME ZONE,
    deleted_at          TIMESTAMP WITH TIME ZONE,
    expires_at          TIMESTAMP WITH TIME ZONE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_msg_conv FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_couple FOREIGN KEY (couple_id) REFERENCES couples (id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_reply FOREIGN KEY (reply_to_message_id) REFERENCES messages (id) ON DELETE SET NULL
);

CREATE INDEX idx_msg_conv_created ON messages (conversation_id, created_at);
CREATE INDEX idx_msg_couple_pinned ON messages (couple_id, pinned);

CREATE TABLE message_reactions (
    id         UUID PRIMARY KEY,
    message_id UUID        NOT NULL,
    user_id    UUID        NOT NULL,
    emoji      VARCHAR(16) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_mr_message FOREIGN KEY (message_id) REFERENCES messages (id) ON DELETE CASCADE,
    CONSTRAINT fk_mr_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_mr_msg_user_emoji UNIQUE (message_id, user_id, emoji)
);

CREATE INDEX idx_mr_message ON message_reactions (message_id);

CREATE TABLE message_reads (
    id         UUID PRIMARY KEY,
    message_id UUID NOT NULL,
    user_id    UUID NOT NULL,
    read_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_mrd_message FOREIGN KEY (message_id) REFERENCES messages (id) ON DELETE CASCADE,
    CONSTRAINT fk_mrd_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_mrd_msg_user UNIQUE (message_id, user_id)
);

CREATE INDEX idx_mrd_message ON message_reads (message_id);

CREATE TABLE location_sessions (
    id               UUID PRIMARY KEY,
    couple_id        UUID        NOT NULL,
    user_id          UUID        NOT NULL,
    status           VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    pin_emoji        VARCHAR(16) NOT NULL DEFAULT '❤️',
    pin_color        VARCHAR(16) NOT NULL DEFAULT '#C58C91',
    duration_minutes INTEGER     NOT NULL DEFAULT 60,
    expires_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    stopped_at       TIMESTAMP WITH TIME ZONE,
    last_latitude    DOUBLE PRECISION,
    last_longitude   DOUBLE PRECISION,
    last_accuracy    DOUBLE PRECISION,
    last_updated_at  TIMESTAMP WITH TIME ZONE,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_ls_couple FOREIGN KEY (couple_id) REFERENCES couples (id) ON DELETE CASCADE,
    CONSTRAINT fk_ls_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_ls_couple_status ON location_sessions (couple_id, status);
CREATE INDEX idx_ls_user_status ON location_sessions (user_id, status);

CREATE TABLE location_updates (
    id         UUID PRIMARY KEY,
    session_id UUID             NOT NULL,
    couple_id  UUID             NOT NULL,
    user_id    UUID             NOT NULL,
    latitude   DOUBLE PRECISION NOT NULL,
    longitude  DOUBLE PRECISION NOT NULL,
    accuracy   DOUBLE PRECISION,
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_lu_session FOREIGN KEY (session_id) REFERENCES location_sessions (id) ON DELETE CASCADE,
    CONSTRAINT fk_lu_couple FOREIGN KEY (couple_id) REFERENCES couples (id) ON DELETE CASCADE,
    CONSTRAINT fk_lu_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_lu_session_recorded ON location_updates (session_id, recorded_at);
