---
id: security/abuse-defense/bot-waf-protection
domain: security
group: abuse-defense
title: Bot Mitigation & Edge WAF Protection
description: Edge Web Application Firewall rules, server-verified invisible/adaptive bot challenges on high-abuse public forms, and automated scanner throttling
order: 51
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Abuse Defense: Bot Mitigation & Edge WAF

Defend public registration, login, voucher/promo redemption, and checkout flows against automated credential stuffing, carding bots, and volumetric HTTP abuse:

1. **Edge WAF & Protocol Filtering:**
   - Deploy managed OWASP Core Rule Set (CRS) WAF rules at the CDN/edge layer (Cloudflare WAF, AWS WAF, or equivalent) with bot-management scoring and automated blocking of known malicious ASN/scanner patterns.
   - Keep WAF rules observable: log rule hits with request correlation IDs and tune false positives via staged `log-only` rollouts before enabling hard blocks on new custom rules.
2. **Server-Verified Bot Challenges on High-Risk Forms:**
   - Protect public signup, password reset, contact/lead capture, OTP dispatch, and voucher redemption endpoints with a low-friction bot challenge (such as Cloudflare Turnstile or hCaptcha) verified **server-side** before triggering email/SMS sends or DB writes.
   - Reject missing, expired, or replayed challenge tokens with explicit server verification timeouts and clean fail-closed/fallback behavior documented in `SECURITY_SPEC.md`.
3. **Velocity & Anomaly Controls:**
   - Pair edge WAF rules with application-layer velocity checks (such as max OTP/SMS sends per phone number and per IP subnet per hour) so automated scripts cannot trigger SMS-pumping or email-bombing bills.

<!-- checklist -->
- [ ] Edge WAF enforces managed OWASP rules and logs blocked/challenged requests with correlation IDs
- [ ] Public signup, OTP/SMS, password-reset, and high-abuse forms require server-side verification of bot-challenge tokens before executing side effects
- [ ] Application velocity caps prevent SMS-pumping, email-bombing, and voucher brute-forcing even if a bot passes initial edge checks
