---
id: backend/addons/payment-webhooks
domain: backend
group: addons
title: Payment Webhooks
description: Signature-verified, idempotent payment webhook processing.
order: 50
disciplines: [shared]
min_level: L3
---

## Payment Webhook Verification

Verify cryptographic webhook signatures before touching ledger state.

<!-- level: L3+ -->
## Replay Window & Idempotent Settlement

Reject stale timestamps and enforce unique provider event IDs.
<!-- /level -->

<!-- checklist -->
- Verify HMAC signature on raw request body
<!-- level: L3+ -->
- Enforce unique event ID constraint for webhook replay safety
<!-- /level -->
