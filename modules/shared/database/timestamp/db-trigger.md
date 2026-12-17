---
id: database/timestamp/db-trigger
domain: database
group: timestamp
title: Database-Managed updated_at Trigger
description: Shared SQL trigger function updating updated_at automatically on every row UPDATE so application code and backfill scripts cannot forget timestamps
order: 100
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - db:sql
conflicts:
  - database/timestamp/app-managed
  - database/engine/mongodb
---

## Timestamp Management: Database Trigger (`updated_at`)

Guarantee accurate `updated_at` timestamps across all services, workers, and maintenance scripts by enforcing updates inside the database engine:

1. **Single Shared Trigger Function:**
   - Define one reusable UTC trigger function in an initial migration (e.g. PostgreSQL `set_updated_at()` assigning `NEW.updated_at = NOW(); RETURN NEW;`, or SQLite `AFTER UPDATE` trigger guarded with `WHEN NEW.updated_at = OLD.updated_at` to prevent recursion).
   - Attach the `BEFORE UPDATE` trigger to every mutable table carrying an `updated_at` column inside the exact migration that creates the table.
   - Default `created_at` and `updated_at` to UTC `NOW()` (`CURRENT_TIMESTAMP`) and mark `created_at` immutable (never overwritten by updates).
2. **Idempotency & No-Op Updates:**
   - Avoid attaching `updated_at` triggers to immutable append-only tables (`audit_logs`, `ledger_entries`), and verify trigger execution in database integration tests.

<!-- checklist -->
- [ ] A single shared UTC `set_updated_at()` trigger function is attached via versioned migrations to every mutable table with `updated_at`
- [ ] `created_at` defaults to UTC `NOW()` and remains immutable, while append-only tables omit update triggers
