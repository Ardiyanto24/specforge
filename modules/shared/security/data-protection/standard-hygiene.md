---
id: security/data-protection/standard-hygiene
domain: security
group: data-protection
title: Standard Data Protection Hygiene
description: Baseline transport encryption, TLS/at-rest encryption, secret and PII log scrubbing, and minimal data collection discipline
order: 40
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/data-protection/pii-governed
  - security/data-protection/encrypted-vault-compliance
---

## Data Protection: Standard Hygiene

Protect user credentials and basic account data cleanly without unnecessary regulatory overhead:

1. **Encryption in Transit & at Rest:**
   - Enforce TLS 1.2+ (prefer TLS 1.3) on all external HTTP traffic and database/cache connections across non-loopback networks; redirect plain HTTP to HTTPS permanently.
   - Enable disk/volume encryption on database hosts and encrypted off-site backups as coordinated with `OPS_GUIDE.md` and `DATABASE_GUIDE.md`.
2. **Data Minimization & Log Redaction:**
   - Collect only fields explicitly needed by `FEATURE_SPEC.md` and `DATABASE_SPEC.md`; never persist raw payment card PAN/CVV numbers (delegate card capture to PCI-compliant payment providers).
   - Redact passwords, session tokens, API keys, and email/phone fields from debug logs, error trackers, and client-visible payloads.
3. **Non-Production Data Isolation:**
   - Populate local and staging environments exclusively with synthetic seed data; never restore raw production backups containing real user data into developer laptops or staging databases.

<!-- checklist -->
- [ ] All public traffic and non-local DB/cache links enforce TLS 1.2+, and storage/backups are encrypted at rest
- [ ] Sensitive credentials and payment card data are never stored unnecessarily or logged in plaintext, and non-prod uses synthetic seeds
