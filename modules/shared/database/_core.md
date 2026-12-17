---
id: database/_core
domain: database
group: _core
title: Database Core
description: Core database design and operational standards spanning L2-L4 (UUID v7, snake_case naming, anti-float money, text+CHECK statuses, ACID transactions, EXPLAIN ANALYZE, and anti-N+1 discipline)
order: 10
disciplines:
  - shared
min_level: L2
max_level: L4
---

## Core Database Schema & Data Integrity Standards

Apply these engine-agnostic database standards across every schema, query, and environment:

1. **Primary Keys & Naming Conventions:**
   - Use time-ordered **UUID v7** primary keys for core business entities so B-tree indexes remain write-friendly and non-enumerable. Append-only event or ledger tables (`audit_logs`, `payment_events`, `ledger_entries`) may use sequential `bigint GENERATED ALWAYS AS IDENTITY` keys.
   - Use English **`snake_case`** for all tables, columns, indexes, and constraints, with **plural** table names (`users`, `orders`, `order_items`).
   - Suffix foreign keys with **`_id`** (`user_id`, `organization_id`) and create explicit indexes on foreign keys used in `JOIN` or `WHERE` filters.
   - Store all timestamps in **UTC** with an **`_at`** suffix (`created_at`, `updated_at`, `paid_at`, `expires_at`), using `timestamptz` on PostgreSQL or consistent UTC ISO-8601 / epoch integers on SQLite.
2. **Exact Monetary Types & Portable Enums:**
   - **Anti-float for money:** Never store currency or financial quantities in `real`, `float`, or `double` columns. Use minor-unit integers (`bigint`, e.g. cents or whole IDR) or exact `numeric(p, s)`.
   - Model bounded status and category columns using **`text` + `CHECK (...)` constraints** rather than native database `ENUM` types so enum values evolve safely in migrations across engines.
3. **Migration & Environment Hygiene:**
   - Every schema, index, constraint, view, or trigger change must be committed as a versioned migration file in the repository. Never alter staging or production schemas manually through an ad-hoc SQL console.
   - **Never** copy raw production dumps containing real user PII into local or staging environments without deterministic anonymization.

<!-- level: L3+ -->
## Production Transactions, Query Efficiency & Guardrails (L3+)

1. **ACID Boundaries & Row Locking:**
   - Wrap multi-table state transitions (e.g. order confirmation + stock decrement + ledger entry) inside a single ACID transaction.
   - Protect concurrent balance, quota, or inventory updates using explicit row locks (`SELECT ... FOR UPDATE`), optimistic version checks, or unique idempotency constraints to prevent race conditions.
2. **Anti-N+1 & Query Plan Verification (`EXPLAIN ANALYZE`):**
   - Eliminate N+1 query loops by fetching associations via explicit joins, `WHERE id = ANY($1)` batching, or preloaded projections; forbid issuing SQL queries inside per-row application loops.
   - Run `EXPLAIN (ANALYZE, BUFFERS)` on every new hot-path query and complex filter before merge to confirm index usage and prevent accidental sequential scans on large tables.
   - Enforce explicit connection pool bounds, `statement_timeout`, and `idle_in_transaction_session_timeout` so runaway queries never exhaust database workers.
<!-- /level -->

<!-- level: L4 -->
## Enterprise Data Governance & Lifecycle (L4)

1. **Zero-Downtime Schema Discipline & ADR Governance:**
   - Apply expand-and-contract deployment steps for destructive or locking DDL changes, and document major partitioning, replication, or tenant-isolation changes in `docs/adr/`.
2. **Verified RPO/RTO & Restore Drills:**
   - Treat untested backups as non-existent: schedule automated restore verification drills aligned with the RPO and RTO targets recorded in `DATABASE_SPEC.md`.
<!-- /level -->

<!-- checklist -->
- [ ] Business tables use UUID v7 primary keys (or bigint identity for append-only logs), plural `snake_case` naming, indexed `_id` foreign keys, and UTC `_at` timestamps
- [ ] Monetary columns avoid floating-point types (`bigint` minor units or exact `numeric`), and status columns use `text` + `CHECK` constraints
- [ ] All schema changes are versioned in migration files with zero manual production DDL and zero raw production PII copied to dev/staging
<!-- level: L3+ -->
- [ ] Multi-step mutations run inside ACID transactions with concurrency guards, hot queries are checked via `EXPLAIN ANALYZE` with zero N+1 loops, and query/pool timeouts are configured
<!-- /level -->
<!-- level: L4 -->
- [ ] Destructive DDL follows zero-downtime expand/contract steps, major data-architecture shifts are logged in `docs/adr/`, and restore drills verify RPO/RTO targets
<!-- /level -->
