---
id: security/abuse-defense/financial-webhook-hardening
domain: security
group: abuse-defense
title: Financial Webhook Hardening
description: Strict HMAC verification and replay protection for financial webhooks.
order: 42
disciplines: [shared]
min_level: L3
---

## Financial Webhook Hardening

Use constant-time signature comparisons and IP allowlists when supported.

<!-- checklist -->
- Verify constant-time signature check on payment webhooks
