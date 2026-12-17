---
id: bridges/auth/managed-oauth-oidc
domain: bridge
group: auth
title: Managed Auth & OAuth 2.0 / OIDC
description: Delegated identity via Auth0, Clerk, Supabase Auth, Keycloak, or Google/GitHub OIDC using Authorization Code + PKCE
order: 53
disciplines:
  - shared
min_level: L2
max_level: L4
---

<!-- target: frontend -->
## Auth Transport: Managed Auth / OAuth OIDC (Frontend)

1. **Authorization Code + PKCE Flow Only:**
   - Always use Authorization Code Flow with **PKCE** (`S256`) and validated `state` / `nonce` parameters; **never** use deprecated Implicit Flow (`response_type=token`) that exposes tokens in URL fragments.
   - Restrict post-login redirect paths (`returnTo`/`next`) strictly to relative internal routes and handle provider cancellation or unverified-email callbacks with clear recovery UI.

<!-- checklist -->
- [ ] OAuth/OIDC flows enforce Authorization Code + PKCE (`S256`) with `state` validation (zero Implicit Flow)
- [ ] Post-login redirect parameters reject external URLs and callback error states render clear recovery UI

<!-- target: backend -->
## Auth Transport: Managed Auth / OIDC (Backend)

1. **JWKS Verification & Local User Provisioning:**
   - Verify OIDC ID/access tokens against the provider's cached JWKS endpoint with strict `iss`, `aud`, `exp`, and signature validation; never trust unverified JWT payloads or client-supplied user IDs.
   - Link accounts using stable immutable provider identifiers (`iss` + `sub`) rather than mutable email addresses, and require verified email (`email_verified === true`) before auto-linking an existing account to prevent pre-hijacking.
   - Keep `OAUTH_CLIENT_SECRET` strictly server-side.

<!-- checklist -->
- [ ] Backend verifies provider tokens against JWKS (`iss`, `aud`, `exp`) and links users by stable `(iss, sub)` rather than mutable email alone
- [ ] Account auto-linking requires verified email claims and `OAUTH_CLIENT_SECRET` remains strictly server-side

<!-- target: security -->
## OAuth / OIDC Security Guardrails (Security)

1. **Exact Redirect URI Allowlist & Least-Privilege Scopes:**
   - Register exact callback URLs in the identity provider (zero wildcard redirect URI paths in production) and request only minimal OAuth scopes (`openid profile email` unless specific integrations require more).
   - Synchronize user deactivation/revocation events (via webhooks or short token TTLs + local status check) so disabled users lose API access promptly.

<!-- checklist -->
- [ ] Identity provider redirect URIs are exact allowlisted URLs and requested scopes follow least privilege
- [ ] Disabled local accounts are rejected by backend authorization even if an external provider token has not yet expired
