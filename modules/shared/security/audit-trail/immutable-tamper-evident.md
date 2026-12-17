---
id: security/audit-trail/immutable-tamper-evident
domain: security
group: audit-trail
title: Immutable Tamper-Evident Audit Ledger
description: Cryptographically hash-chained append-only audit ledger paired with WORM off-site archival and automated integrity verification for regulated compliance
order: 72
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - security/audit-trail/auth-and-admin-events
  - security/audit-trail/structured-security-audit
---

## Security Audit Trail: Immutable Tamper-Evident Ledger

Guarantee forensic non-repudiation so neither an external attacker nor a privileged insider can alter or delete historical audit entries undetected:

1. **Append-Only Schema & Cryptographic Hash Chaining:**
   - Store audit entries in an append-only ledger table (coordinated with `database/addons/audit-log-ledger`) with database privileges strictly revoked for `UPDATE` and `DELETE` on all runtime and operational service roles.
   - Compute a per-partition or per-tenant cryptographic chain hash (`entry_hash = SHA-256(prev_hash || canonical_payload || timestamp_utc || seq_no)`) or keyed HMAC on write so any silent modification, deletion, or reordering breaks the chain immediately.
2. **WORM Off-Site Archival & Periodic Verification:**
   - Continuously stream or ship sealed audit log batches to an independent WORM (Write-Once-Read-Many) archive such as S3 Object Lock in Compliance/Governance mode in a separate cloud account with no delete permissions from the application cluster.
   - Run an automated scheduled verifier job that checks hash-chain continuity across live and archived segments and fires a `Critical` security alert on any mismatch or sequence gap.
3. **Comprehensive Regulated Coverage:**
   - Capture every authentication event, SSO/SCIM provisioning event, RBAC/ABAC policy change, vault plaintext decrypt/unmask event, financial state change, and break-glass operator action with full actor, tenant, reason, and `trace_id` context.

<!-- checklist -->
- [ ] Security audit ledger enforces append-only DB permissions (no `UPDATE`/`DELETE`) with cryptographic hash-chaining across sequential entries
- [ ] Sealed audit batches archive to isolated WORM object storage (Object Lock) in an independent account/bucket with no app delete capability
- [ ] Scheduled automated integrity verification validates hash-chain continuity and triggers a `Critical` alert on any tamper or sequence gap
