-- HideOUT-connect Phase 1 Schema
-- Designed for PostgreSQL 16 (and compatible with H2 MODE=PostgreSQL for zero-setup dev/tests).
-- All UUID primary keys are generated in the application layer. All timestamps are UTC.

CREATE TABLE users (
    id                  UUID PRIMARY KEY,
    email               VARCHAR(255) NOT NULL UNIQUE,
    password_hash       VARCHAR(255) NOT NULL,
    display_name        VARCHAR(80)  NOT NULL,
    bio                 VARCHAR(320),
    avatar_url          VARCHAR(512),
    timezone            VARCHAR(64)  NOT NULL DEFAULT 'UTC',
    account_role        VARCHAR(24)  NOT NULL DEFAULT 'USER',
    email_verified      BOOLEAN      NOT NULL DEFAULT FALSE,
    last_active_at      TIMESTAMP WITH TIME ZONE,
    deleted_at          TIMESTAMP WITH TIME ZONE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_active ON users (deleted_at);

CREATE TABLE couples (
    id                      UUID PRIMARY KEY,
    space_name              VARCHAR(100) NOT NULL DEFAULT 'Our HideOUT',
    relationship_start_date DATE,
    anniversary_date        DATE,
    timezone                VARCHAR(64)  NOT NULL DEFAULT 'UTC',
    status                  VARCHAR(24)  NOT NULL DEFAULT 'PENDING_PARTNER',
    created_by_user_id      UUID         NOT NULL,
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_couples_created_by FOREIGN KEY (created_by_user_id) REFERENCES users (id)
);

CREATE TABLE couple_members (
    id          UUID PRIMARY KEY,
    couple_id   UUID        NOT NULL,
    user_id     UUID        NOT NULL,
    member_role VARCHAR(24) NOT NULL,
    status      VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    joined_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    left_at     TIMESTAMP WITH TIME ZONE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_cm_couple FOREIGN KEY (couple_id) REFERENCES couples (id) ON DELETE CASCADE,
    CONSTRAINT fk_cm_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_cm_couple_user UNIQUE (couple_id, user_id)
);

CREATE INDEX idx_cm_user_status ON couple_members (user_id, status);
CREATE INDEX idx_cm_couple_status ON couple_members (couple_id, status);

CREATE TABLE invitations (
    id                   UUID PRIMARY KEY,
    couple_id            UUID         NOT NULL,
    created_by_user_id   UUID         NOT NULL,
    accepted_by_user_id  UUID,
    invitee_email        VARCHAR(255),
    token_hash           VARCHAR(128) NOT NULL UNIQUE,
    token_hint           VARCHAR(16)  NOT NULL,
    status               VARCHAR(24)  NOT NULL DEFAULT 'PENDING',
    expires_at           TIMESTAMP WITH TIME ZONE NOT NULL,
    accepted_at          TIMESTAMP WITH TIME ZONE,
    revoked_at           TIMESTAMP WITH TIME ZONE,
    created_at           TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at           TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_inv_couple FOREIGN KEY (couple_id) REFERENCES couples (id) ON DELETE CASCADE,
    CONSTRAINT fk_inv_creator FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_inv_acceptor FOREIGN KEY (accepted_by_user_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX idx_inv_couple_status ON invitations (couple_id, status);
CREATE INDEX idx_inv_expires ON invitations (expires_at);

CREATE TABLE user_sessions (
    id                  UUID PRIMARY KEY,
    user_id             UUID         NOT NULL,
    token_family_id     UUID         NOT NULL,
    refresh_token_hash  VARCHAR(128) NOT NULL UNIQUE,
    device_name         VARCHAR(120),
    user_agent          VARCHAR(512),
    ip_address          VARCHAR(64),
    expires_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    last_used_at        TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at          TIMESTAMP WITH TIME ZONE,
    replaced_by_id      UUID,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_user ON user_sessions (user_id, revoked_at);
CREATE INDEX idx_sessions_family ON user_sessions (token_family_id);

CREATE TABLE password_reset_tokens (
    id          UUID PRIMARY KEY,
    user_id     UUID         NOT NULL,
    token_hash  VARCHAR(128) NOT NULL UNIQUE,
    expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at     TIMESTAMP WITH TIME ZONE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_prt_user ON password_reset_tokens (user_id);

CREATE TABLE privacy_settings (
    id                     UUID PRIMARY KEY,
    user_id                UUID    NOT NULL UNIQUE,
    show_online_status     BOOLEAN NOT NULL DEFAULT TRUE,
    show_last_active       BOOLEAN NOT NULL DEFAULT TRUE,
    show_read_receipts     BOOLEAN NOT NULL DEFAULT TRUE,
    show_typing_indicator  BOOLEAN NOT NULL DEFAULT TRUE,
    allow_mood_sharing     BOOLEAN NOT NULL DEFAULT TRUE,
    location_sharing_optin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at             TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at             TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_privacy_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE audit_logs (
    id            UUID PRIMARY KEY,
    user_id       UUID,
    couple_id     UUID,
    event_type    VARCHAR(64) NOT NULL,
    ip_address    VARCHAR(64),
    user_agent    VARCHAR(512),
    details_json  TEXT,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_audit_user ON audit_logs (user_id, created_at);
CREATE INDEX idx_audit_couple ON audit_logs (couple_id, created_at);
CREATE INDEX idx_audit_event ON audit_logs (event_type, created_at);
