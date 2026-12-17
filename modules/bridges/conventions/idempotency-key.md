---
id: bridges/conventions/idempotency-key
domain: bridge
group: conventions
title: Idempotency-Key Contract (Critical Mutations)
description: End-to-end Idempotency-Key header contract preventing duplicate orders, payments, or state mutations across network retries
order: 64
disciplines:
  - shared
min_level: L3
max_level: L4
---

<!-- target: frontend -->
## Critical Mutation Contract: `Idempotency-Key` (Frontend)

1. **Stable Key Per User Intent (Not Per Retry):**
   - Generate one cryptographically random UUID (`crypto.randomUUID()`) per logical user action (e.g. clicking "Pay Now" or opening a checkout attempt) and attach it as the `Idempotency-Key` header on all critical `POST`/`PATCH` mutations defined in `BACKEND_SPEC.md`.
   - Reuse the **exact same** `Idempotency-Key` when automatically retrying after a network timeout or `5xx`; generate a fresh key only when the user intentionally edits the payload or starts a new distinct action.

<!-- checklist -->
- [ ] Critical mutations attach a UUID `Idempotency-Key` header generated once per logical user intent
- [ ] Automatic network retries reuse the same `Idempotency-Key` while edited or new actions generate a fresh key

<!-- target: backend -->
## Critical Mutation Contract: `Idempotency-Key` (Backend)

1. **Atomic Lock, Payload Fingerprint & Replay Semantics:**
   - Require `Idempotency-Key` on every critical mutation endpoint (payments, order creation, payouts, ledger transfers) and scope uniqueness strictly by `(actor_or_tenant_id, endpoint, idempotency_key)`.
   - Compute a canonical SHA-256 fingerprint of the request payload:
     - Same key + same fingerprint + completed -> return the stored original status code and response body without re-executing side effects.
     - Same key + **different** fingerprint -> reject with `422` / `409` (`idempotency.payload_mismatch`).
     - Same key while the first request is still in progress -> reject cleanly with `409 Conflict` (`idempotency.in_progress`) so concurrent duplicates cannot race.
   - Persist the idempotency record creation/completion atomically with the business mutation transaction wherever possible.

<!-- checklist -->
- [ ] Critical mutation endpoints require `Idempotency-Key` scoped per actor/tenant + route and verify request payload hash
- [ ] Concurrent duplicate keys return `409 Conflict` and completed duplicate keys replay the original response without duplicating side effects

<!-- target: database -->
## Idempotency Key Storage (Database)

1. **Unique Scoped Ledger Table & TTL Retention:**
   - Create an `idempotency_keys` table with a `UNIQUE (scope_id, route_key, idempotency_key)` constraint, `request_hash`, `status` (`in_progress` | `completed` | `failed`), `response_status`, `response_body`, `created_at`, and `expires_at` (minimum 24-72h retention).
   - Prune expired rows via scheduled maintenance so the table remains compact and fast.

<!-- checklist -->
- [ ] `idempotency_keys` enforces a unique constraint on `(scope_id, route_key, idempotency_key)` with payload hash and status tracking
- [ ] Expired idempotency records are pruned on a defined TTL schedule (>=24h retention)
