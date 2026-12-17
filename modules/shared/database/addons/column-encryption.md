---
id: database/addons/column-encryption
domain: database
group: addons
title: Application-Level Column Encryption (Envelope AEAD)
description: Envelope AEAD encryption (AES-256-GCM / ChaCha20-Poly1305) for sensitive PII/secrets at rest with key versioning, HMAC blind indexes, and safe key rotation
order: 132
disciplines:
  - shared
min_level: L4
max_level: L4
---

## Database Add-on: Column-Level Encryption (Envelope AEAD)

Protect regulated PII, government IDs, bank account numbers, and third-party OAuth/API secrets even if a raw database snapshot or read-only replica is compromised:

1. **Authenticated Encryption & Key Versioning:**
   - Encrypt sensitive columns in the application layer using **AEAD** (**AES-256-GCM** or **XChaCha20-Poly1305**) with a fresh random CSPRNG nonce per write and explicit **Associated Data (AAD)** binding the ciphertext to `(table_name, row_id, column_name)` so an attacker cannot swap encrypted blobs between rows or users.
   - Store a `key_version` prefix/column alongside every ciphertext (`*_enc` column) using **Envelope Encryption** (Data Encryption Keys wrapped by a KMS/Vault Key Encryption Key) so key rotation works incrementally without downtime.
2. **Exact-Match Lookups via Keyed Blind Index:**
   - Never use deterministic unkeyed hashes (plain `SHA-256`) for low-entropy fields like national IDs or phone numbers (vulnerable to rainbow-table reversal). When exact-match lookup on an encrypted column is needed, store a separate **keyed HMAC-SHA256 blind index** (`*_bidx`) using a dedicated secret pepper key managed in the KMS/secret manager.
3. **Zero Plaintext Leakage:**
   - Never log, index, or expose decrypted values in error messages, metrics, or debug traces, and keep encryption keys strictly outside the database itself.

<!-- checklist -->
- [ ] Sensitive columns use AEAD (`AES-256-GCM` or `XChaCha20-Poly1305`) with unique CSPRNG nonces, row-bound AAD, and explicit `key_version` metadata
- [ ] Exact-match queries on encrypted columns use a separately keyed HMAC-SHA256 blind index (`*_bidx`) instead of raw deterministic hashes
- [ ] Master encryption keys live outside the database in KMS/Secret Manager with a documented zero-downtime key rotation workflow
