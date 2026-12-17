---
id: bridges/auth/jwt-bearer
domain: bridge
group: auth
title: JWT Bearer Header (Authorization)
description: Standard Authorization Bearer JWT transport for cross-origin APIs, mobile/third-party clients, and OAuth access tokens
order: 52
disciplines:
  - shared
min_level: L2
max_level: L4
---

<!-- target: frontend -->
## Auth Transport: JWT Bearer Header (Frontend)

1. **In-Memory Access Token & XSS Containment:**
   - Keep short-lived Bearer access tokens strictly in JavaScript memory (closure/module state), **never** in `localStorage` where any third-party script or XSS vector can exfiltrate persistent tokens.
   - Pair in-memory Bearer access tokens with an `HttpOnly` refresh cookie (or OIDC PKCE silent refresh) to restore sessions cleanly across page reloads without leaking refresh credentials to JS.
   - Attach `Authorization: Bearer <token>` exclusively inside the central API client and only to allowlisted API hosts (never forward user Bearer tokens to arbitrary external URLs).

<!-- checklist -->
- [ ] Bearer access tokens live in memory only (never persisted in `localStorage`) and are sent solely to allowlisted API origins
- [ ] Session restoration after reload uses an `HttpOnly` refresh flow or OIDC PKCE without exposing long-lived refresh tokens to JS

<!-- target: backend -->
## Auth Transport: JWT Bearer Header (Backend)

1. **Strict Token Verification Middleware:**
   - Parse strictly `Authorization: Bearer <token>` (reject tokens passed in URL query strings, which leak into proxy/browser logs).
   - Pin allowed signing algorithms, verify signature against trusted JWKS/key store, and enforce `iss`, `aud`, `exp`, and `nbf` claims before attaching the authenticated principal to request context.
   - Return `401 Unauthorized` with `WWW-Authenticate: Bearer` on missing/expired tokens and `403 Forbidden` when authenticated scope/permissions are insufficient.

<!-- checklist -->
- [ ] Backend accepts Bearer tokens strictly via the `Authorization` header (never URL query params) and pins allowed algorithms + `iss`/`aud`/`exp`
- [ ] Auth failures distinguish `401` (unauthenticated) from `403` (unauthorized) cleanly

<!-- target: security -->
## Bearer Token Leak Prevention (Security)

1. **Zero Logging & Short Lifetimes:**
   - Redact `Authorization` headers unconditionally from structured access logs, error trackers (Sentry), and outbound trace attributes.
   - Enforce short access token TTLs (5-15m) and explicit audience scoping (`aud`) so tokens minted for one service cannot be replayed against another API.

<!-- checklist -->
- [ ] `Authorization` headers are scrubbed from all logs, error trackers, and traces
- [ ] Bearer tokens enforce short TTLs and strict audience (`aud`) binding
