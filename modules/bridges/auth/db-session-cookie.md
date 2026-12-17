---
id: bridges/auth/db-session-cookie
domain: bridge
group: auth
title: Database Session Cookie (HttpOnly)
description: Server-backed opaque session ID stored in an HttpOnly, Secure, SameSite cookie enabling instant revocation and zero token exposure to JS
order: 50
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - bridges/auth/jwt-cookie
---

<!-- target: frontend -->
## Auth Transport: DB Session Cookie (Frontend)

1. **Zero JavaScript Token Handling:**
   - Never read, parse, or store session cookies in `document.cookie`, `localStorage`, or `sessionStorage`. Rely on the browser sending the `HttpOnly` cookie automatically on same-origin or `credentials: "include"` requests.
   - Fetch current user session state via a dedicated `GET /api/.../me` (or server-side RSC helper) and handle `401 Unauthorized` centrally by clearing client caches and redirecting cleanly to `/login`.

<!-- checklist -->
- [ ] Frontend never reads or stores session credentials in JS storage (`localStorage`/`sessionStorage`)
- [ ] Centralized `401` handling clears client caches and redirects safely to login without open redirects

<!-- target: backend -->
## Auth Transport: DB Session Cookie (Backend)

1. **High-Entropy Opaque Session IDs & Rotation:**
   - Generate session tokens with at least 256 bits of CSPRNG entropy and store only their cryptographic hash (`SHA-256`) in the sessions table/store so a database read leak cannot hijack active sessions.
   - Issue cookies with `HttpOnly`, `Secure` (in non-local HTTPS), `SameSite=Lax` (or `Strict` for admin panels), and `Path=/`.
   - Rotate the session ID on login, privilege elevation, and password change (preventing session fixation), and delete/invalidate the session record immediately on logout.
2. **CSRF Defense on Cookie Mutations:**
   - Verify `Origin`/`Referer` headers (and double-submit/synchronizer CSRF token where cross-site forms could occur) on all state-changing routes.

<!-- checklist -->
- [ ] Session cookies enforce `HttpOnly`, `Secure`, `SameSite=Lax|Strict`, rotate on login/privilege change, and invalidate immediately on logout
- [ ] Only cryptographic hashes of high-entropy session IDs are persisted in storage, and mutations enforce CSRF origin checks

<!-- target: database -->
## Session Storage Schema & Cleanup (Database)

1. **Indexed Session Table & Expiry Pruning:**
   - Store `token_hash` (unique index), `user_id` (indexed FK), `expires_at`, `revoked_at`, `ip_address`, and `user_agent` (for active-device management and incident forensics).
   - Schedule periodic pruning of expired sessions so the `sessions` table does not grow unboundedly.

<!-- checklist -->
- [ ] Sessions table indexes `token_hash` (unique) and `user_id` with explicit `expires_at` and revocation support
- [ ] Expired session rows are pruned periodically to prevent table bloat

<!-- target: security -->
## Session Cookie Security Controls (Security)

1. **Absolute & Idle Timeouts:**
   - Enforce both an idle timeout and an absolute maximum session lifetime aligned with the app's exposure profile, and revoke all active sessions for a user upon password reset or account suspension.

<!-- checklist -->
- [ ] Sessions enforce both idle and absolute expiry ceilings
- [ ] Password reset or account suspension immediately revokes all existing sessions for that user
