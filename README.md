# HideOUT-connect

> **Your world. Your person. Your HideOUT.**

HideOUT-connect is an invite-only, private full-stack platform designed exclusively for exactly two connected users.

## Stack

- **Frontend:** React.js (Vite, JavaScript ES6+ only), Tailwind CSS, Framer Motion, Zustand, React Router, Axios, Lucide Icons, PWA-ready.
- **Backend:** Java 21 (bytecode target), Spring Boot 3.4, Spring Security, Spring Data JPA, PostgreSQL, Flyway, JWT with refresh-token rotation, OpenAPI/Swagger, Redis (optional in local dev).
- **Design System:** **Midnight Sanctuary** — Obsidian (`#111315`), Charcoal (`#202326`), Muted Burgundy (`#783D4B`), Warm Ivory (`#F0E9DF`), Dusty Rose (`#C58C91`), Muted Sage (`#849487`).

## Current Milestone: Phase 1 Complete — Private Chat & Location Sharing Available

Implemented end-to-end in Phase 1:
- Monorepo layout (`frontend/`, `backend/`, `docs/`), Docker Compose, and `.env.example`.
- PostgreSQL + Flyway migration (`V1__auth_and_couples.sql`) for `users`, `couples`, `couple_members`, `invitations`, `user_sessions`, `password_reset_tokens`, `privacy_settings`, and `audit_logs`.
- Spring Security + JWT access tokens + refresh-token rotation with reuse detection (revoking the entire session family on replay).
- Single-use, expiring, SHA-256 hashed private invitation tokens enforcing **strictly 2 active members per couple** (rejecting any 3rd user).
- Forgot password / password reset flow (logs reset link locally when SMTP is not configured).
- Central `CoupleAuthorizationService` verifying couple ownership on every protected operation.
- Profile management, privacy settings, security settings (active sessions, revoke, logout all, change password, JSON data export, account deletion).
- Complete **Midnight Sanctuary** React frontend with Landing, Registration, Login, Forgot/Reset Password, Invitation Acceptance, First-Time Setup, Dashboard, Private Chat, Profile, Privacy Settings, and Security Settings — responsive desktop sidebar + mobile bottom navigation.
- Authenticated two-person chat with persisted wallpaper presets/custom HTTPS image URLs, plus explicit, time-limited live location sharing with couple-only access and customizable emoji pins. Messages and location refresh through authenticated REST polling.
- Real 1:1 audio/video calls with authenticated ephemeral signaling, plus couple-only profile-photo uploads. Calls request camera/microphone permission only when started or accepted; media is peer-to-peer and not recorded or stored by the app.
- Extra animated appearance themes (including hearts, snow, petals, fireflies, and aurora) honor the device's reduced-motion preference.
- Automated backend (JUnit 5 + Mockito + MockMvc) and frontend (Vitest + React Testing Library) tests.

## Roadmap

- **Phase 1 (Current):** Project setup, Midnight Sanctuary design system, Spring Boot, PostgreSQL/Flyway, Auth, Refresh-Token Rotation, Private Invitation System, Dashboard foundation, Profile/Privacy/Security.
- **Phase 2:** Core private chat and WebRTC audio/video calling are available; real-time WebSocket/STOMP delivery, chat media attachments, reactions, read receipts, typing indicators, and Redis online presence remain planned.
- **Phase 3:** Multiplayer Game Lounge (Chess, Tic-Tac-Toe, Connect Four, Checkers, Ludo, UNO Classic/Flip/All Wild, Couple & Creative games) with server-side validation.
- **Phase 4:** Google Meet OAuth integration, Watch & Listen Together. Consent-based live location sharing is available in chat.
- **Phase 5:** Our Space — Memories, Love Letters, Time Capsule, Anniversary calendar, Daily Questions, Mood Sharing, Shared Bucket List, Surprise System.
- **Phase 6:** Security audit, Playwright E2E suite, responsive polish, production deployment.

## Local Development

### Option A: With Docker Compose (PostgreSQL 16 + Redis 7)

```bash
cp .env.example .env
docker compose up -d postgres redis
```

### Option B: Zero-Setup Local Mode (H2 in PostgreSQL compatibility mode)

No Docker or PostgreSQL required for local testing. Start the backend with the `dev` profile:

```bash
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
```

(If `mvn` is not on your `PATH`, add your Apache Maven `bin/` directory to `PATH` or invoke `mvn.cmd` directly, e.g. on this machine: `C:\Program Files\Apache\Maven\apache-maven-3.10.0\bin\mvn.cmd`.)

- Backend API: `http://localhost:8080/api/v1`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Health Check: `http://localhost:8080/api/v1/health`

Production camera/microphone access requires HTTPS (localhost is exempt). For calls across restrictive NATs or firewalls, configure a TURN service with `CALL_TURN_URLS` and `CALL_TURN_SHARED_SECRET`; coturn must enable `use-auth-secret` and use the matching `static-auth-secret`. The backend issues expiring TURN credentials and never sends the shared secret to browsers. Without TURN, some networks may not establish a peer connection.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

- Frontend: `http://localhost:5173` (proxies `/api` to `http://localhost:8080`)

## Running Tests

```bash
# Backend
cd backend
mvn test

# Frontend
cd frontend
npm test
```

## Documentation

- [Architecture](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
