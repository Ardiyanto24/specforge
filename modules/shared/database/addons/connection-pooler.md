---
id: database/addons/connection-pooler
domain: database
group: addons
title: Dedicated Connection Pooler (PgBouncer / Supavisor)
description: External SQL connection pooler in transaction mode protecting database max_connections with prepared-statement safety and separate direct migration URLs
order: 130
disciplines:
  - shared
min_level: L4
max_level: L4
requires:
  - db:sql
conflicts:
  - database/engine/sqlite-local
  - database/engine/turso-libsql
  - database/engine/mongodb
---

## Database Add-on: Dedicated Connection Pooler (PgBouncer / Supavisor)

Place a dedicated connection pooler (**PgBouncer**, **PgCat**, **Supavisor**, or **RDS Proxy**) between high-concurrency application replicas and the database server:

1. **Transaction-Mode Pooling Rules:**
   - Configure runtime application traffic on **transaction pooling mode** (`pool_mode = transaction`) so thousands of short-lived client connections multiplex cleanly over a small pool of PostgreSQL backend processes (typically `2x-4x` DB vCPUs).
   - **Mandatory compatibility checks for transaction mode:**
     - Never rely on session-level state (`SET` without `LOCAL`, `CREATE TEMP TABLE`, session-level `pg_advisory_lock`, or `LISTEN/NOTIFY`) over the transaction-pooled URL; use `SET LOCAL` inside explicit transactions instead.
     - Configure drivers appropriately for transaction-mode prepared statements (`pgx` `QueryExecModeSimpleProtocol` / `DefaultQueryExecModeCacheDescribe` or PgBouncer 1.21+ `max_prepared_statements`; Prisma `?pgbouncer=true`; `asyncpg` `statement_cache_size=0`).
2. **Direct Migration Bypass & Pool Monitoring:**
   - Keep schema migrations (`DIRECT_DATABASE_URL`) and long-lived `LISTEN/NOTIFY` workers routed directly to the primary database, bypassing the transaction pooler.
   - Monitor pooler `cl_waiting` queue depth, pool utilization, and `server_reset_query` / `reserve_pool_timeout` to detect saturation before requests time out.

<!-- checklist -->
- [ ] Runtime traffic uses transaction-mode pooling with driver prepared-statement compatibility and zero session-level `SET` / `TEMP TABLE` leakage
- [ ] Schema migrations and session-scoped workers connect via a separate `DIRECT_DATABASE_URL` bypassing transaction pooling
- [ ] Pooler wait queue (`cl_waiting`), active server connections, and acquire timeouts are explicitly sized and monitored
