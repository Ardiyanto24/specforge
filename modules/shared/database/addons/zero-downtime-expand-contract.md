---
id: database/addons/zero-downtime-expand-contract
domain: database
group: addons
title: Zero-Downtime Expand & Contract Migrations
description: Multi-step backward-compatible schema migration discipline banning blocking DDL locks and breaking column drops during rolling application deployments
order: 133
disciplines:
  - shared
min_level: L4
max_level: L4
requires:
  - db:sql
---

## Database Add-on: Zero-Downtime Expand & Contract Migrations

Ensure database migrations never break running older application instances during rolling, blue-green, or canary deployments:

1. **Mandatory 4-Phase Expand-and-Contract Protocol:**
   - **Phase 1 (Expand):** Add new nullable columns, new tables, or `NOT VALID` constraints first so both old and new application code run cleanly against the expanded schema.
   - **Phase 2 (Dual-Write & Backfill):** Deploy application code writing both old and new representations, then backfill historical rows in throttled batches (`LIMIT 1000` with short sleeps) to avoid replication lag and table lock storms.
   - **Phase 3 (Switch Reads & Validate):** Validate constraints non-blockingly (`ALTER TABLE ... VALIDATE CONSTRAINT ...`, which acquires `SHARE UPDATE EXCLUSIVE` rather than `ACCESS EXCLUSIVE`) and switch reads to the new column/table.
   - **Phase 4 (Contract):** Only in a **subsequent release** after all older app instances have retired, drop the legacy column, trigger, or table.
2. **Non-Blocking DDL Guardrails:**
   - **Red line:** Never issue bare `RENAME COLUMN`, `DROP COLUMN`, `ALTER COLUMN TYPE` (triggering full table rewrite), or non-concurrent `CREATE INDEX` directly in a single production release on active large tables.
   - Always set explicit `SET lock_timeout = '3s';` (with retry wrapper in CI/deploy) on every DDL step so a blocked `ACCESS EXCLUSIVE` lock never queues behind a long read query and stalls the entire fleet.

<!-- checklist -->
- [ ] Breaking renames, type changes, and column drops follow multi-release Expand -> Dual-Write/Backfill -> Validate -> Contract phases
- [ ] Constraints use `NOT VALID` + `VALIDATE CONSTRAINT`, indexes use `CONCURRENTLY`, and production DDL enforces short `lock_timeout` bounds
- [ ] Historical backfills execute in bounded, throttled batches rather than single-transaction full-table updates
