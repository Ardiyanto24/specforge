---
id: database/engine/postgres-vps
domain: database
group: engine
title: PostgreSQL Self-Hosted (VPS)
description: Self-hosted PostgreSQL on a private VPS with native extensions, explicit timeouts, private-network isolation, and encrypted off-site backups
order: 20
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - db:postgres
  - db:sql
conflicts:
  - database/engine/postgres-managed
  - database/engine/sqlite-local
  - database/engine/turso-libsql
  - database/engine/supabase
  - database/engine/mysql-mariadb
  - database/engine/mongodb
---

<!-- target: database -->
## Database Engine: PostgreSQL Self-Hosted (VPS)

1. **PostgreSQL Types & Extensions:**
   - Use `timestamptz` for all UTC timestamps, `uuid` for business primary keys, `bigint` or `numeric(p, s)` for monetary values, `jsonb` for structured semi-dynamic metadata, and `text` + `CHECK` for statuses.
   - Install required extensions (`citext`, `pg_trgm`, `pg_stat_statements`) explicitly inside versioned initial migrations so every environment stays reproducible.
2. **Connection & Resource Hygiene:**
   - Connect applications via internal DNS/hostname (never hardcoded IP addresses) with TLS enabled in production.
   - Configure explicit `statement_timeout`, `lock_timeout`, `idle_in_transaction_session_timeout`, and bounded application pool sizes aligned with PostgreSQL `max_connections`.

<!-- level: L3+ -->
3. **Maintenance & Observability Tuning (L3+):**
   - Tune `shared_buffers`, `work_mem`, `effective_cache_size`, and autovacuum thresholds to fit VPS RAM, and monitor slow queries via `pg_stat_statements` plus table/index bloat.
<!-- /level -->

<!-- checklist -->
- [ ] Schema uses `timestamptz`, `uuid`, `bigint`/`numeric` money types, `text` + `CHECK`, and migration-managed PostgreSQL extensions
- [ ] Runtime connections use hostnames with TLS and explicit `statement_timeout`, `lock_timeout`, and pool bounds
<!-- level: L3+ -->
- [ ] Memory parameters, autovacuum settings, and `pg_stat_statements` slow-query visibility are configured for production VPS sizing
<!-- /level -->

<!-- target: ops -->
## PostgreSQL VPS Network Isolation & Operations

1. **Zero Public Exposure:**
   - **Never** expose PostgreSQL port `5432` to the public internet (`0.0.0.0:5432`). Restrict access strictly to a private Docker network, private VPC/VLAN, or encrypted WireGuard/SSH tunnel.
2. **Dedicated Disk, Upgrades & Restore Verification:**
   - Mount PostgreSQL data directories on dedicated persistent storage with disk usage alerts (`>= 80%` Warning, `>= 90%` Critical) so full disks never corrupt WAL writes.
   - Run encrypted backups off-site to a separate storage provider and verify restore scripts against an isolated test instance on a regular schedule.

<!-- checklist -->
- [ ] PostgreSQL port `5432` is bound strictly to private networking with zero public internet exposure
- [ ] Persistent storage has disk-usage alerting and encrypted off-site backups are verified by periodic restore tests
