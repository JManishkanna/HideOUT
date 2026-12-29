# HideOUT-connect Architecture

## Overview

HideOUT-connect is a two-tier web application structured as a clean monorepo:

- `frontend/` — React.js + Vite SPA (JavaScript ES6+ only), Tailwind CSS (**Midnight Sanctuary** tokens), Zustand state, Axios with refresh-token rotation, Framer Motion, React Router with lazy routes.
- `backend/` — Spring Boot 3.4 REST API (`/api/v1`) using layered modular packages (`config`, `security`, `auth`, `user`, `couple`, `invitation`, `common`).

## Security & Privacy Model

1. **Invite-only two-member invariant:**
   - Every couple supports at most **2 active members** (`couple_members` with `status = 'ACTIVE'`).
   - Creating a new space registers the creator as `OWNER`.
   - Generating an invitation produces a 256-bit cryptographically random URL-safe token. Only its **SHA-256 hash** is stored in PostgreSQL (`invitations.token_hash`).
   - Accepting an invitation runs in a serializable/locked transaction (`PESSIMISTIC_WRITE` on the couple row) that verifies:
     - Token exists, is `PENDING`, and has not expired.
     - Accepting user is not already an active member of another couple.
     - Couple currently has fewer than 2 active members.
   - Any attempt by a 3rd user to join fails with `409 Conflict` / `403 Forbidden`.

2. **Authentication & Refresh-Token Rotation:**
   - Passwords hashed with BCrypt (strength 12).
   - Short-lived JWT access tokens (15 min default) signed with HMAC-SHA256 (`jjwt`).
   - Long-lived opaque refresh tokens (30 days default) stored as **SHA-256 hashes** in `user_sessions` and delivered both via `HttpOnly; SameSite=Lax` cookie (`hideout_refresh`) and optional JSON fallback for non-browser API clients.
   - Each refresh rotates the session token within the same `token_family_id`.
   - **Reuse detection:** if a previously rotated refresh token is replayed, the entire `token_family_id` is revoked immediately and an audit log event is recorded.

3. **Central Couple Authorization (`CoupleAuthorizationService`):**
   - Never trusts client-supplied `userId` or `coupleId`.
   - Extracts authenticated user from `SecurityContextHolder`.
   - Verifies active membership and ownership for every couple-scoped resource before returning data.

4. **Rate Limiting & Auditing:**
   - In-memory sliding-window rate limiter filter protecting `/api/v1/auth/**` and public invitation validation endpoints.
   - Structured `audit_logs` table records registration, login, failed login, refresh reuse detection, logout, password changes/resets, invitation generation/revocation/acceptance, data exports, and account deletions.

## Profiles

- `dev` — Zero-setup local development using H2 in PostgreSQL compatibility mode with Flyway migrations, in-memory presence/cache, and console logging of password-reset tokens.
- `prod` — PostgreSQL 16 + Redis 7 + strict CORS + Secure cookies.
