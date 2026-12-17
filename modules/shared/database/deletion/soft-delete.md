---
id: database/deletion/soft-delete
domain: database
group: deletion
title: Soft Delete (deleted_at + Partial Unique Indexes)
description: Recoverable logical deletion via nullable deleted_at timestamps with partial unique indexes, consistent query filters, and PII erasure compliance
order: 90
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/deletion/hard-delete
---

## Deletion Policy: Soft Delete (`deleted_at`)

Use nullable `deleted_at timestamptz NULL` on business entities that require undo recovery, historical referential integrity, or audit traceability:

1. **Partial Unique Indexes & Mandatory Filtering:**
   - Replace plain unique constraints on reusable natural keys (`email`, `slug`, `code`) with **partial unique indexes** (`CREATE UNIQUE INDEX uq_users_email_active ON users (email) WHERE deleted_at IS NULL;`) so soft-deleted rows do not permanently block re-registration of the same identifier.
   - Include `AND deleted_at IS NULL` in every active read, lookup, count, and join query; document which admin/audit queries intentionally inspect archived rows.
2. **Privacy Erasure & Retention Bounds:**
   - Soft delete does **not** satisfy legal right-to-erasure (GDPR / UU PDP) requests on its own: pair soft-delete with a scheduled retention purge or PII anonymization workflow (`email = 'deleted-' || id || '@redacted.invalid'`, clearing personal fields) once legal retention windows expire.
   - Do not add `deleted_at` to ephemeral join/session tables or immutable append-only audit/ledger tables.

<!-- checklist -->
- [ ] Active natural-key uniqueness uses partial indexes (`WHERE deleted_at IS NULL`) and all active queries filter `deleted_at IS NULL`
- [ ] Retention purge or PII anonymization procedure exists for right-to-erasure compliance on soft-deleted user records
