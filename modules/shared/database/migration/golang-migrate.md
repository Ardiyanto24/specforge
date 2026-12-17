---
id: database/migration/golang-migrate
domain: database
group: migration
title: golang-migrate
description: Paired .up.sql and .down.sql versioned migrations via golang-migrate with dirty-state recovery procedures and pre-deploy execution
order: 51
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - lang:go
  - db:sql
conflicts:
  - database/migration/goose
  - database/migration/dbmate
  - database/migration/prisma-migrate
  - database/migration/typeorm-migration
  - database/migration/drizzle-kit
  - database/migration/alembic
  - database/migration/sqlx-migrate
  - database/migration/atlas
---

## Schema Migration Tool: `golang-migrate`

Manage relational schema evolution with **`golang-migrate`** using paired forward and rollback SQL files under `db/migrations/`:

1. **Paired Migration Files & Immutability:**
   - Generate every migration as a timestamped pair (`YYYYMMDDHHMMSS_description.up.sql` and `YYYYMMDDHHMMSS_description.down.sql`).
   - Wrap multi-statement DDL cleanly, avoid running `CREATE INDEX CONCURRENTLY` inside explicit `BEGIN`/`COMMIT` blocks, and guard table-altering DDL with `SET lock_timeout = '5s';`.
   - Never edit an already-deployed migration file; always add a new forward migration.
2. **Pre-Deploy Execution & Dirty-State Discipline:**
   - Run `migrate -path db/migrations -database "$DIRECT_DATABASE_URL" up` as a dedicated pre-deploy step (never inside HTTP server boot).
   - Document the recovery procedure if `schema_migrations.dirty = true` occurs after a failed DDL statement: inspect the actual schema state first before ever invoking `migrate force <version>`.
   - Validate clean `up` execution against an empty CI database on every migration PR.

<!-- checklist -->
- [ ] Migrations use paired timestamped `.up.sql` and `.down.sql` files and never edit previously deployed versions
- [ ] `migrate up` runs as a dedicated pre-deploy step with explicit `lock_timeout` and documented `dirty` state recovery
- [ ] CI verifies migrations apply cleanly from scratch on every PR touching `db/migrations/`
