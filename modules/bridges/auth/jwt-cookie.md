---
id: bridges/auth/jwt-cookie
domain: bridge
group: auth
title: JWT in HttpOnly Cookie (Access + Refresh)
description: Short-lived signed JWT access token paired with rotating HttpOnly refresh token cookie for stateless verification plus safe revocation
order: 51
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - bridges/auth/db-session-cookie
---

<!-- target: frontend -->
## Auth Transport: JWT HttpOnly Cookie (Frontend)

1. **Automatic Cookie Flow & Single-Flight Refresh:**
   - Never expose access or refresh JWTs to browser JavaScript (`localStorage` is forbidden). Let `HttpOnly` cookies carry tokens automatically.
   - Deduplicate concurrent `401` refresh attempts in the central API client using a single in-flight refresh promise so parallel requests on an expired access token do not trigger refresh-token reuse lockouts.

<!-- checklist -->
- [ ] Neither access nor refresh JWTs are stored in browser JavaScript storage (`localStorage`/`sessionStorage`)
- [ ] Central API client deduplicates concurrent `401` refresh calls into one single-flight refresh request

<!-- target: backend -->
## Auth Transport: JWT HttpOnly Cookie (Backend)

1. **Short Access TTL & Rotating Refresh Family:**
   - Keep access JWT lifetimes short (5-15 minutes), pin explicit signing algorithm (`EdDSA`/`ES256`/`RS256` or strong `HS256`, rejecting `alg: none`), and validate `iss`, `aud`, `exp`, and `nbf` strictly.
   - Issue refresh tokens in a path-scoped `HttpOnly; Secure; SameSite=Lax` cookie, persist only their hash in DB/Redis, rotate on every refresh, and revoke the entire token family if refresh reuse is detected.
   - Verify `Origin`/`Referer` headers on mutating endpoints and refresh endpoints to prevent CSRF.

<!-- checklist -->
- [ ] Access JWTs are short-lived (5-15m) with pinned signing algorithm and strict `iss`/`aud`/`exp` verification
- [ ] Refresh tokens are stored hashed, rotated on every use with reuse-detection family revocation, and protected by CSRF origin checks

<!-- target: security -->
## JWT Cookie Hardening (Security)

1. **Minimal Claims & Key Rotation:**
   - Include only non-sensitive identity claims (`sub`, `role`, `tenant_id`, `jti`, `exp`) inside JWT payloads; never place raw PII or secrets in base64-readable JWT claims.
   - Support `kid` (key ID) header rotation so signing keys can rotate cleanly without invalidating every active user instantaneously.

<!-- checklist -->
- [ ] JWT payloads exclude sensitive PII/secrets and support key rotation (`kid`) cleanly
- [ ] Logout revokes the active refresh token family server-side and clears both auth cookies
