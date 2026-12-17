---
id: security/abuse-defense/financial-webhook-hardening
domain: security
group: abuse-defense
title: Financial & Payment Webhook Hardening
description: Cryptographic raw-body signature verification, timestamp replay windows, deduplicated idempotent settlement, and authoritative amount/currency validation for payment webhooks
order: 52
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Abuse Defense: Financial & Payment Webhook Hardening

Treat every inbound payment gateway callback, settlement webhook, and refund notification as untrusted external input until cryptographically verified and reconciled against authoritative database state:

1. **Raw-Body Signature & Replay-Window Verification:**
   - Verify the provider's cryptographic signature (HMAC-SHA256 / Ed25519 / RSA) against the **exact raw request bytes** before JSON parsing, using constant-time comparison and a dedicated webhook signing secret.
   - Reject stale callbacks outside a bounded timestamp tolerance window (for example `<= 5 minutes`) when the provider supplies a signed timestamp header, preventing replay attacks.
   - Support dual-secret verification during webhook signing-secret rotation without dropping live payment events.
2. **Idempotent Event Ingestion & State-Machine Guard:**
   - Persist every verified webhook's unique `provider_event_id` in a `UNIQUE`-constrained inbox table inside the same ACID database transaction that updates payment/order state; return `200 OK` cleanly on duplicate deliveries without re-executing fulfillment or wallet credits.
   - Never trust client-side redirect/return URLs (`?status=paid`) to mark an order paid; settle payment state exclusively from verified server-to-server webhooks or authoritative server-side status polling against the payment gateway API.
3. **Amount, Currency & Origin Integrity:**
   - Assert that the webhook's `amount` (in exact minor integer units), `currency`, and `merchant_order_id` match the expected pending order record in the database before transitioning state; flag mismatches as `Critical` security alerts and halt fulfillment.

<!-- checklist -->
- [ ] Inbound payment webhooks verify cryptographic signatures against raw request bytes with constant-time comparison and reject expired replay timestamps
- [ ] Webhook processing deduplicates by unique `provider_event_id` inside an ACID transaction and never settles orders from unverified client redirect parameters
- [ ] Settlement checks verify exact minor-unit amount, currency, and valid order state transition, alerting immediately on any mismatch
