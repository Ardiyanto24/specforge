---
id: database/engine/turso-libsql
domain: database
group: engine
title: Turso / LibSQL (Edge SQLite)
description: Managed LibSQL / Turso SQLite-compatible edge database suited to serverless and low-latency reads with explicit token scoping and migration discipline
order: 23
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - db:sqlite
  - db:sql
conflicts:
  - database/engine/postgres-vps
  - database/engine/postgres-managed
  - database/engine/sqlite-local
  - database/engine/supabase
  - database/engine/mysql-mariadb
  - database/engine/mongodb
  - database/schema/multi-schema
  - database/isolation/multi-role
  - database/isolation/rls
  - database/addons/pgvector
  - backend/jobs/db-backed-queue
  - database/replication/primary-replica
  - database/replication/multi-primary
  - database/addons/connection-pooler
---

## Database Engine: Turso / LibSQL (Edge SQLite)

Use **Turso / LibSQL** when pairing SQLite's lightweight relational model with serverless or edge runtimes without managing TCP connection pools:

1. **Strict SQLite Dialect & Foreign Key Enforcement:**
   - Follow SQLite-compatible schema rules (`TEXT` ISO-8601 UTC or `INTEGER` epoch timestamps, `INTEGER` minor-unit money, `TEXT` + `CHECK` statuses) and explicitly enforce `PRAGMA foreign_keys = ON` in migrations and local dev testing.
   - Keep multi-statement mutations batched in explicit LibSQL transactions (`tx` / batch API) to minimize network round-trips over HTTP/Hrana transport.
2. **Auth Token Scoping & Local Parity:**
   - Keep `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` strictly server-side; issue read-only tokens for read-only workers and rotate auth tokens periodically.
   - Run a local LibSQL server (`sqld` / `turso dev`) or local SQLite file with the exact same migration files during development and CI tests so tests never touch production databases.

<!-- level: L3+ -->
3. **Embedded Replica Consistency & PITR (L3+):**
   - If using embedded replicas for ultra-low-latency reads, document sync cadence and handle read-your-own-writes immediately after mutations by routing post-write reads to the primary or awaiting replica sync.
   - Enable Turso automated Point-in-Time Recovery (PITR) and verify logical dump exports to independent off-site storage.
<!-- /level -->

<!-- checklist -->
- [ ] `TURSO_AUTH_TOKEN` stays strictly server-side with least-privilege token scoping and local `sqld`/SQLite test parity
- [ ] Multi-step mutations execute inside explicit LibSQL transactions with `foreign_keys` enforced and UTC/minor-unit conventions
<!-- level: L3+ -->
- [ ] Post-write consistency rules (for embedded replicas) and PITR/off-site backup verification are documented and tested
<!-- /level -->
