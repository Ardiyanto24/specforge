---
id: security/exposure/controlled-internal
domain: security
group: exposure
title: Controlled Internal Exposure Profile
description: Security posture for known, authenticated internal teams or invited partners behind strict authentication and optional network/VPN restrictions
order: 20
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/exposure/public-standard
  - security/exposure/high-risk-regulated
---

## Exposure Profile: Controlled Internal

This application serves a bounded, known audience (internal staff, operations teams, or explicitly invited B2B partners) rather than anonymous public self-registration:

1. **Closed Entry & Invitation-Only Provisioning:**
   - Disable open public self-registration endpoints completely. Create user accounts only via administrator invitation tokens (short-lived, single-use, hashed at rest) or corporate identity provider provisioning.
   - Enforce mandatory authentication on every application route except explicit health probes (`/healthz`) and login/callback endpoints.
2. **Session Hygiene & Network Boundary:**
   - Configure bounded idle and absolute session timeouts suitable for internal consoles, and immediately revoke active sessions when an employee or partner is deactivated.
   - When the system is strictly internal, restrict ingress via VPN, private mesh (Tailscale/WireGuard), Zero-Trust Access proxy, or IP allowlist as documented in `OPS_SPEC.md`, and keep search indexing disabled (`X-Robots-Tag: noindex, nofollow`).
3. **Proportional Abuse Controls:**
   - Apply reasonable per-account and per-IP login attempt throttling and password-reset limits to stop credential stuffing without introducing unnecessary public CAPTCHA friction for trusted internal workflows.

<!-- checklist -->
- [ ] Open public self-registration is disabled; onboarding uses single-use hashed invites or corporate IdP provisioning
- [ ] Account deactivation immediately invalidates active sessions and tokens, and internal apps emit `X-Robots-Tag: noindex, nofollow`
- [ ] Login and password-reset endpoints enforce brute-force throttling and ingress restrictions match `OPS_SPEC.md`
