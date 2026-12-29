# HideOUT-connect API Documentation

Base URL: `/api/v1`  
Interactive Swagger UI: `/swagger-ui.html`  
OpenAPI JSON: `/v3/api-docs`

## Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Application liveness check |

## Authentication (`/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register user (optionally accepts `inviteToken` or creates a new private space) |
| `POST` | `/auth/login` | Public | Sign in and receive JWT access token + rotated refresh cookie |
| `POST` | `/auth/refresh` | Cookie / Body | Rotate refresh token (with reuse detection) and issue new access token |
| `POST` | `/auth/logout` | Cookie / Auth | Revoke current refresh-token session and clear cookie |
| `POST` | `/auth/logout-all` | Bearer | Revoke all active sessions for current user |
| `POST` | `/auth/forgot-password` | Public | Generate expiring password-reset token (returns generic message) |
| `POST` | `/auth/reset-password` | Public | Reset password using single-use token and revoke all sessions |
| `POST` | `/auth/change-password` | Bearer | Change password after verifying current password |
| `GET` | `/auth/sessions` | Bearer | List active device sessions |
| `DELETE` | `/auth/sessions/{sessionId}` | Bearer | Revoke a specific session |

## Users (`/users`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/users/me` | Bearer | Get current user profile, privacy settings, and couple summary |
| `PATCH` | `/users/me` | Bearer | Update display name, bio, avatar URL, timezone |
| `POST` | `/users/me/avatar` | Bearer | Upload a profile image (multipart `file`, maximum 10 MB) |
| `GET` | `/users/{ownerId}/avatar/{filename}` | Bearer | Read a profile image owned by the current user or active partner |
| `GET` | `/users/me/privacy` | Bearer | Get current user privacy settings |
| `PATCH` | `/users/me/privacy` | Bearer | Update online/last-active/location/mood privacy settings |
| `GET` | `/users/me/export` | Bearer | Export personal & space account data as JSON |
| `DELETE` | `/users/me` | Bearer | Confirm password and permanently delete account |

## Couples (`/couples`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/couples/me` | Bearer | Get connected couple space, members (privacy-filtered), days together, anniversary countdown |
| `POST` | `/couples` | Bearer | Create a private couple space if user is not already in one |
| `PATCH` | `/couples/me` | Bearer | Update space name, relationship start date, anniversary date, timezone |

## Invitations (`/invitations`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/invitations` | Bearer | Generate a single-use expiring invitation token for the couple |
| `GET` | `/invitations` | Bearer | List invitations belonging to the authenticated user's couple |
| `DELETE` | `/invitations/{invitationId}` | Bearer | Revoke a pending invitation |
| `GET` | `/invitations/validate/{token}` | Public | Validate an invitation token (returns non-sensitive preview) |
| `POST` | `/invitations/accept` | Bearer | Accept an invitation token and link the authenticated user as partner |

## Private Chat (`/chat`)

All endpoints require a Bearer access token and an active two-member couple space. Messages and location updates are read through short-interval client polling.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/chat/conversation` | Bearer | Get or create the couple's conversation and wallpaper preferences |
| `PATCH` | `/chat/conversation/wallpaper` | Bearer | Save a supported wallpaper preset, optional HTTPS/data image, and dim level |
| `GET` | `/chat/messages?page=0&size=50` | Bearer | Get a page of active messages (maximum page size 100) |
| `POST` | `/chat/messages` | Bearer | Send a text message |

## Audio / Video Calls (`/calls`)

All call and signaling operations require a Bearer access token and an active two-member couple space. Signaling is short-lived, in-memory state exchanged through REST polling; a backend restart ends ongoing calls, and this signaling mode requires a single backend instance. Audio/video is negotiated peer-to-peer and is not recorded or stored by the application. Browser camera/microphone access requires HTTPS except on localhost, and the browser asks for permission only when a call is started or accepted.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/calls/ice-servers` | Bearer | Get STUN and configured TURN ICE server details; TURN credentials are temporary |
| `POST` | `/calls` | Bearer | Start an audio or video call |
| `GET` | `/calls/incoming` | Bearer | Poll for an incoming call |
| `GET` | `/calls/{callId}` | Bearer | Get the status of an incoming or active call |
| `POST` | `/calls/{callId}/accept` | Bearer | Accept an incoming call |
| `POST` | `/calls/{callId}/decline` | Bearer | Decline an incoming call |
| `POST` | `/calls/{callId}/signals` | Bearer | Send an SDP offer/answer or ICE candidate |
| `GET` | `/calls/{callId}/signals?after={sequence}` | Bearer | Poll for signaling messages addressed to the caller |
| `POST` | `/calls/{callId}/heartbeat` | Bearer | Keep an active call alive |
| `POST` | `/calls/{callId}/end` | Bearer | End the call |

For TURN relay support, configure `CALL_TURN_URLS` and `CALL_TURN_SHARED_SECRET`. The TURN service (for example, coturn) must use the same secret with `use-auth-secret`; the backend creates expiring HMAC credentials. Without TURN, restrictive NAT/firewall networks may prevent a direct peer connection.

## Live Location (`/location-sessions`)

Sharing requires location consent in Privacy settings and a separate explicit start action. Sessions expire after a selected 5–240 minute duration. Only couple members can read the current location; stopping or expiry ends updates. The API retains only the latest coordinates per session.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/location-sessions` | Bearer | Get active, consented shares in the current couple |
| `POST` | `/location-sessions` | Bearer | Explicitly start a time-limited share with a pin emoji |
| `PUT` | `/location-sessions/{sessionId}/location` | Bearer | Update the owner's latest coordinates |
| `PATCH` | `/location-sessions/{sessionId}/pin` | Bearer | Change the owner's pin emoji |
| `DELETE` | `/location-sessions/{sessionId}` | Bearer | Stop the owner's active share |
