---
id: database/addons/audit-log-ledger
domain: database
group: addons
title: Append-Only Audit Log & Financial Ledger
description: Immutable append-only audit_logs and double-entry ledger_entries protected by revoked UPDATE/DELETE grants, anti-mutation triggers, and atomic idempotent writes
order: 131
disciplines:
  - shared
min_level: L4
max_level: L4
---

<!-- target: database -->
## Database Add-on: Append-Only Audit Log & Ledger

1. **Dual-Layer Immutability (`REVOKE` + Trigger):**
   - Treat `audit_logs` and financial `ledger_entries` as strictly **append-only**. Never correct an accounting error by editing or deleting historical rows; post a new compensating `reversal`/`adjustment` entry referencing the original entry ID.
   - **Layer 1 (Privilege Lock):** `REVOKE UPDATE, DELETE, TRUNCATE` on audit and ledger tables from all runtime application roles.
   - **Layer 2 (Database Trigger):** Attach a `BEFORE UPDATE OR DELETE` trigger raising an unconditional exception (`RAISE EXCEPTION 'append-only table cannot be modified'`) so even buggy maintenance scripts cannot rewrite history.
   - Enforce `idempotency_key text NOT NULL UNIQUE` on ledger posting batches and enforce balanced double-entry invariants (sum of debits equals sum of credits per `journal_id`) with minor-unit `bigint` amounts.

<!-- checklist -->
- [ ] `UPDATE`, `DELETE`, and `TRUNCATE` are revoked from runtime roles and blocked by a `BEFORE UPDATE OR DELETE` trigger on audit/ledger tables
- [ ] Financial ledgers enforce unique `idempotency_key`, minor-unit integer amounts, and append-only reversal entries rather than row edits

<!-- target: backend -->
## Atomic Audit Logging & Ledger Posting (Backend)

1. **Same-Transaction Atomicity & Safe Metadata:**
   - Write `audit_logs` entries inside the **same database transaction** as the triggering sensitive mutation (role/permission changes, PII admin exports, payout approvals, session revocations), recording `actor_id`, `tenant_id`, `action`, `entity_type`, `entity_id`, `ip_address`, `request_id`, and secret-free `metadata`.
   - Post `ledger_entries` atomically inside the same transaction as order/payout state transitions while holding `SELECT ... FOR UPDATE` on the affected account balance row to prevent concurrent overdrafts.

<!-- checklist -->
- [ ] Sensitive mutations write `audit_logs` and `ledger_entries` inside the same ACID database transaction as the business state change
- [ ] Audit metadata redacts passwords, tokens, raw PAN/secrets, and captures `actor_id` and `request_id`

<!-- target: ops -->
## Audit & Ledger Retention Governance (Ops)

1. **Compliance Retention & Break-Glass Shell Access:**
   - Align backup retention and WORM/object-lock archival for audit and ledger tables with regulatory periods defined in `DATABASE_SPEC.md` and `SECURITY_SPEC.md`.
   - Restrict direct production database superuser/shell access to audited break-glass procedures with ticket references.

<!-- checklist -->
- [ ] Backup retention and immutable archival protect audit/ledger history per compliance requirements
- [ ] Direct production DB shell access requires audited break-glass approval
