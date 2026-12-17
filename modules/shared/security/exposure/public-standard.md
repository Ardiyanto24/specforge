---
id: security/exposure/public-standard
domain: security
group: exposure
title: Public Standard Exposure Profile
description: Security posture for open-internet applications with self-registration, anonymous traffic, anti-enumeration auth flows, and continuous bot/abuse defense
order: 21
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/exposure/controlled-internal
  - security/exposure/high-risk-regulated
auto_include:
  - observability/signals/security-abuse-signals
  - security/abuse-defense/rate-limit-standard
---

## Exposure Profile: Public Standard

This application is exposed to the open internet with anonymous visitors, public self-registration, and continuous automated scanning or credential-stuffing traffic from day one:

1. **Anti-Enumeration & Hardened Public Auth Flows:**
   - Return uniform, timing-consistent responses on login, registration, and password-reset flows so attackers cannot enumerate valid emails or phone numbers.
   - Require email or phone ownership verification before unlocking sensitive actions (public posting, payouts, outbound invites), invalidate old password-reset tokens upon reuse or password change, and enforce account lockout or progressive backoff on repeated failed logins.
2. **Untrusted Input & Public Surface Hardening:**
   - Treat every public endpoint (search, pagination, checkout, registration, public profile) as a denial-of-service and scraping target: enforce strict payload size caps, max page-size bounds (`limit <= 100`), query complexity caps, and per-IP/per-account rate limits.
   - Separate public unauthenticated routes clearly from authenticated user routes and privileged admin surfaces (distinct route prefixes, stricter session lifetimes, and mandatory MFA for admin operators).
3. **Continuous Abuse Signal Integration:**
   - Emit structured security telemetry for failed login bursts, rate-limit `429` spikes, suspicious registration surges, and unauthorized `403` probes so `OBSERVABILITY_GUIDE.md` alerts surface active attacks early.

<!-- checklist -->
- [ ] Public login, registration, and password-reset endpoints prevent account enumeration and apply progressive backoff or throttling
- [ ] All public endpoints enforce strict body-size limits, bounded pagination (`limit` cap), and active rate limiting
- [ ] Admin surfaces are cleanly isolated from public routes and require MFA for privileged operator accounts
