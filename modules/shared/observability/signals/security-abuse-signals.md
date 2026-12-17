---
id: observability/signals/security-abuse-signals
domain: observability
group: signals
title: Security & Abuse Signals
description: Real-time detection signals for brute-force login bursts, 401/403 authorization probes, 429 rate-limit spikes, WAF blocks, and webhook signature failures
order: 31
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Monitored Signals: Security & Abuse Spikes

Surface active attacks, credential stuffing, and misconfigured security controls rapidly through dedicated security telemetry:

1. **Authentication & Authorization Anomaly Signals:**
   - Track failed login bursts per IP, per account, and globally; spike alerts on `401 Unauthorized` and `403 Forbidden` (potential IDOR scanning or broken auth deployment); and surges in password-reset or OTP requests.
   - Emit high-visibility events whenever privileged role grants, MFA disables, API key creations, or admin impersonation sessions occur.
2. **Rate-Limit, WAF & Webhook Integrity Signals:**
   - Monitor `429 Too Many Requests` rates by route tier and edge WAF challenge/block counts so DDoS, scraping, or bot campaigns are visible in real time.
   - Trigger immediate **`Critical`** security alerts on repeated invalid payment webhook signatures, unexpected amount/currency mismatches, or cross-tenant access denials (at L4 / multi-tenant).

<!-- checklist -->
- [ ] Failed login bursts, `401`/`403` probe spikes, OTP/reset surges, and privileged role changes emit monitored security signals
- [ ] `429` rate-limit spikes, WAF blocks, and invalid payment webhook signatures trigger actionable alerts aligned with `OBSERVABILITY_SPEC.md`
