---
id: security/data-protection/encrypted-vault-compliance
domain: security
group: data-protection
title: Encrypted Vault & Regulated Compliance
description: Envelope encryption (KMS/HSM), application-level column encryption with key rotation, tokenized sensitive vault storage, and strict regulatory data governance
order: 42
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - security/data-protection/standard-hygiene
  - security/data-protection/pii-governed
---

## Data Protection: Encrypted Vault & Regulated Compliance

Apply cryptographic isolation so even a raw database snapshot leak or compromised DBA credential cannot expose regulated sensitive records (national IDs, tax IDs, medical records, bank account numbers, OAuth/API secrets):

1. **Envelope Encryption & Key Management Separation:**
   - Encrypt highly sensitive fields at the application layer using authenticated encryption (**AES-256-GCM** or **XChaCha20-Poly1305**) with unique per-record nonces and Associated Data (`AAD` binding `tenant_id` + `table` + `record_id` to prevent ciphertext swapping).
   - Store Data Encryption Keys (DEKs) wrapped by a Key Encryption Key (KEK) managed inside an external KMS/HSM or dedicated secret manager, strictly isolated from the database server and database backups (`ENC_KEYS` never live on the DB host).
2. **Versioned Key Rotation & Blind Indexes:**
   - Prefix or tag every encrypted value with `key_version` (e.g. `v2:<nonce>:<ciphertext>:<tag>`) so keys rotate smoothly without downtime via dual-read and background re-encryption jobs.
   - When exact-match lookup is required on an encrypted field (such as national ID or email), store a separate keyed **HMAC-SHA256 blind index** using a dedicated pepper key distinct from the encryption key.
3. **Vault Isolation & Access Justification:**
   - Isolate ultra-sensitive attributes into a dedicated logical vault table or service boundary with narrow read scopes, masked default API projections (`****1234`), and mandatory security audit logging on every plaintext unmask/decrypt event.

<!-- checklist -->
- [ ] Regulated sensitive fields use authenticated encryption (AES-256-GCM / XChaCha20-Poly1305) with per-record nonces, AAD binding, and versioned key rotation
- [ ] Encryption keys (`KEK`/`ENC_KEYS`) are managed externally from the database host and excluded from all database backups
- [ ] Exact lookups on encrypted columns use keyed HMAC blind indexes, APIs return masked projections by default, and plaintext decrypts emit audit events
