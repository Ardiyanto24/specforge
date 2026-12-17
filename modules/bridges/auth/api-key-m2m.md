---
id: bridges/auth/api-key-m2m
domain: bridge
group: auth
title: Machine-to-Machine (M2M) API Keys
description: Scoped server-to-server API keys stored exclusively as cryptographic hashes with key prefixes, expiry, rotation, and audit logging
order: 54
disciplines:
  - shared
min_level: L3
max_level: L4
---

<!-- target: backend -->
## Auth Transport: M2M API Keys (Backend)

1. **Show-Once Generation, Prefixed Format & Constant-Time Hash Verification:**
   - Generate high-entropy API keys with an identifiable non-secret prefix (e.g. `sf_live_<prefix>_<secret>`) so leaked keys are caught by secret scanners and operators can identify which key was used without seeing the secret.
   - Display the full raw API key **exactly once** at creation time; immediately hash it (`HMAC-SHA256` with server pepper or `SHA-256` on >=256-bit CSPRNG entropy) and verify incoming keys using constant-time comparison.
   - Accept M2M keys via dedicated headers (`Authorization: Bearer <key>` or `X-API-Key`), never in URL query strings, and enforce fine-grained scope/permission checks plus dedicated per-key rate limits.

<!-- checklist -->
- [ ] API keys use identifiable prefixes, show raw values once on creation, and verify hashes in constant time
- [ ] Keys are accepted only via headers (never query params) with explicit scope checks and per-key rate limits

<!-- target: database -->
## M2M API Key Persistence (Database)

1. **Hashed Key Lifecycle Table:**
   - Store `key_prefix`, `key_hash` (unique index), `owner_id`/`tenant_id`, `scopes`, `expires_at`, `revoked_at`, and `last_used_at` (updated asynchronously/throttled to avoid write amplification on hot paths).
   - **Never** store plaintext API keys in any table, migration seed, or backup log.

<!-- checklist -->
- [ ] API key records store only `key_prefix` and unique `key_hash` with `scopes`, `expires_at`, and `revoked_at` (zero plaintext keys)
- [ ] `last_used_at` tracking is throttled or async so hot M2M traffic does not cause DB write contention

<!-- target: security -->
## M2M API Key Governance (Security)

1. **Overlapping Rotation & Redaction:**
   - Support multiple active keys per integration so partners can rotate credentials with zero downtime before revoking the old key.
   - Scrub `X-API-Key` and `Authorization` headers from logs/traces and emit structured security audit events for key creation, scope change, and revocation.

<!-- checklist -->
- [ ] Integrations support overlapping dual-key rotation and emit audit logs on key creation/revocation
- [ ] Raw API keys are redacted from all application logs, traces, and error payloads
