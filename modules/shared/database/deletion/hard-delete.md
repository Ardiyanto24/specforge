---
id: database/deletion/hard-delete
domain: database
group: deletion
title: Hard Delete (Explicit Cascades & Audit Archival)
description: Physical row deletion with explicit ON DELETE RESTRICT/CASCADE rules, pre-delete audit archival for sensitive entities, and lean unique constraints
order: 91
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/deletion/soft-delete
---

## Deletion Policy: Hard Delete

Physically delete obsolete rows so tables stay compact, unique constraints stay simple, and PII erasure is immediate:

1. **Explicit Foreign Key `ON DELETE` Actions:**
   - Declare an intentional `ON DELETE` rule on every foreign key:
     - Use **`ON DELETE RESTRICT`** on parent records that must never vanish while financial, invoice, or historical child records exist (require archiving or status transition instead).
     - Use **`ON DELETE CASCADE`** strictly for tightly owned dependent children (`order_items`, `user_sessions`, `oauth_tokens`) whose lifecycle never outlives the parent.
     - Use **`ON DELETE SET NULL`** when retaining an anonymized historical row after a user/creator account is removed.
2. **Pre-Delete Audit Trail & Batch Purges:**
   - Whenever deleting sensitive or regulated records, write an immutable summary event into `audit_logs` inside the **same database transaction** before issuing `DELETE`.
   - Execute bulk cleanup deletions in bounded chunks (`LIMIT 1000`) to avoid long table locks and replication lag spikes.

<!-- checklist -->
- [ ] Every foreign key declares an explicit `ON DELETE` policy (`RESTRICT`, `CASCADE`, or `SET NULL`) matching entity lifecycle rules
- [ ] Sensitive deletions record an audit event inside the same transaction, and bulk deletes run in bounded batches
