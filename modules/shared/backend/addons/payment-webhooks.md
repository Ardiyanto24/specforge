---
id: backend/addons/payment-webhooks
domain: backend
group: addons
title: Payment Gateways & Webhook Integrity
description: Production payment integration rules covering server-computed amounts, cryptographic webhook signature verification, replay protection, and idempotent settlement
order: 60
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Backend Add-on: Payment Gateways & Webhook Integrity

Treat every external payment callback and checkout mutation as an untrusted financial boundary:

1. **Server-Computed Totals & Anti-Float:**
   - **Never** trust prices, discounts, tax amounts, or payment statuses supplied by the browser or client app. Compute payable totals strictly server-side from authoritative catalog/pricing records using exact minor-unit integers (`int64`) or fixed-precision decimals.
   - Generate an explicit `Idempotency-Key` per checkout/charge attempt so client retries or double-clicks never create duplicate payment intents.
2. **Cryptographic Webhook Verification & Replay Protection:**
   - Capture the **raw request bytes** prior to JSON parsing and verify the provider's HMAC/asymmetric webhook signature using constant-time comparison (`hmac.Equal` / `crypto.timingSafeEqual`). Reject invalid or missing signatures immediately with `401`/`400`.
   - Enforce timestamp tolerance windows (e.g. `<= 5 minutes` when the provider signs timestamps) to defeat replay attacks.
3. **Atomic Idempotent Settlement & Reconciliation:**
   - Record every accepted webhook `provider_event_id` in a `payment_webhook_events` table with a `UNIQUE` constraint inside the **same database transaction** that transitions the order/invoice state (using `SELECT ... FOR UPDATE` on the order row).
   - Return `200 OK` idempotently for already-processed `provider_event_id` deliveries and validate allowed state transitions (e.g. never transition a `refunded` or `paid` order back to `pending` on out-of-order webhooks).
   - Provide a scheduled reconciliation check or server-to-server status verification endpoint to recover from dropped webhooks.

<!-- checklist -->
- [ ] Payable totals are computed strictly server-side in minor-unit integers or exact decimals (zero floats) with per-attempt idempotency keys
- [ ] Payment webhooks verify cryptographic signatures over raw request bytes using constant-time comparison and enforce timestamp replay windows
- [ ] Webhook processing deduplicates `provider_event_id` atomically inside the same DB transaction as state transitions with strict state-machine guards
