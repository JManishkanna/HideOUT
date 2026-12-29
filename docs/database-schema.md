# HideOUT-connect Database Schema

All primary keys are `UUID` (generated in the application layer for clean portability across PostgreSQL 16 and H2 PostgreSQL compatibility mode). All timestamps use UTC (`TIMESTAMP WITH TIME ZONE`).

## Phase 1 Migration (`V1__auth_and_couples.sql`)

| Table | Purpose | Key Constraints |
|---|---|---|
| `users` | Account identity, profile, password hash, role, deletion state | Unique `email` |
| `couples` | Private shared space metadata (name, anniversary date, timezone, status) | Max 2 active members enforced transactionally |
| `couple_members` | Links users to a couple with role (`OWNER`, `PARTNER`) and status | Unique `(couple_id, user_id)` |
| `invitations` | Single-use expiring invite tokens stored as SHA-256 hashes | Unique `token_hash`, FK to `couples` & `users` |
| `user_sessions` | Refresh-token rotation records with `token_family_id` and revocation | Unique `refresh_token_hash`, FK to `users` |
| `password_reset_tokens` | Single-use expiring password reset tokens (SHA-256 hashed) | Unique `token_hash`, FK to `users` |
| `privacy_settings` | Per-user privacy toggles (online status, last active, mood, location opt-in) | Unique `user_id` |
| `audit_logs` | Security and lifecycle event audit trail with JSON metadata | Indexed on `(user_id, created_at)` and `(couple_id, created_at)` |

## Implemented and Planned Migrations

- **V2 (Chat & Location):** `conversations`, `messages`, `message_reactions`, `message_reads`, `location_sessions`, and `location_updates`. Live sharing stores the latest coordinates on the active session; the application does not write a location history.
- **V3 (Phase 3, planned):** `game_rooms`, `game_moves`.
- **V4 (Phase 4, planned):** `meet_sessions`, `playlists`, `shared_activities`.
- **V5 (Phase 5, planned):** `memories`, `memory_media`, `love_letters`, `calendar_events`, `daily_questions`, `daily_answers`, `notifications`.
