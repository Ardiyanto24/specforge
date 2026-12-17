---
id: database/engine/sqlite-local
domain: database
group: engine
title: SQLite Local File (WAL Mode)
description: Single-node embedded SQLite configured with WAL mode, foreign keys, busy_timeout, single-writer discipline, and Litestream/snapshot backup
order: 22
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
  - database/engine/turso-libsql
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
  - ops/topology/multi-instance-load-balanced
---

## Database Engine: SQLite Local File (WAL Mode)

Use embedded **SQLite** strictly for single-node deployments where operational simplicity beats horizontal write scaling:

1. **Mandatory Startup Pragmas:**
   - Apply required pragmas on every connection open before running application queries:
     - `PRAGMA journal_mode = WAL;` (enables concurrent readers alongside one writer)
     - `PRAGMA foreign_keys = ON;` (SQLite disables FK enforcement by default)
     - `PRAGMA busy_timeout = 5000;` (prevents immediate `SQLITE_BUSY` failures under short write contention)
     - `PRAGMA synchronous = NORMAL;` (balanced WAL durability)
2. **Single-Writer Pool & Transaction Hygiene:**
   - Use `BEGIN IMMEDIATE` for write transactions so SQLite acquires the write lock up front instead of deadlocking on read-to-write upgrades.
   - Keep a single writer connection (`MaxOpenConns(1)` for writes, optionally paired with a separate read-only pool) and never place SQLite database files on network filesystems (NFS/SMB) where file locking breaks.
3. **Backup Integrity (Never Raw `cp` While Live):**
   - **Never** back up an active WAL-mode SQLite file with plain `cp` or `rsync` while the app is writing (risks corrupting half-checkpointed WAL state). Use `sqlite3 .backup`, `VACUUM INTO`, or continuous replication via **Litestream** to off-site object storage.

<!-- checklist -->
- [ ] Every SQLite connection initializes `journal_mode=WAL`, `foreign_keys=ON`, `busy_timeout=5000`, and `synchronous=NORMAL`
- [ ] Write transactions use `BEGIN IMMEDIATE` on local persistent disk (never NFS) with single-writer serialization
- [ ] Live backups use `.backup`, `VACUUM INTO`, or Litestream rather than raw file copies
