---
id: database/migration/goose
domain: database
group: migration
title: Goose (Go SQL Migrations)
description: Versioned SQL and Go migrations via pressly/goose with explicit Up/Down blocks, lock timeouts, and separate deploy-step execution
order: 50
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - lang:go
  - db:sql
conflicts:
  - database/migration/golang-migrate
  - database/migration/dbmate
  - database/migration/prisma-migrate
  - database/migration/typeorm-migration
  - database/migration/drizzle-kit
  - database/migration/alembic
  - database/migration/sqlx-migrate
  - database/migration/atlas
---

## Schema Migration Tool: Goose (`pressly/goose`)

Manage all relational schema changes with **Goose** using sequential/timestamped SQL files under `db/migrations/`:

1. **File Structure & Transactional Safety:**
   - Every migration file contains explicit `-- +goose Up` and `-- +goose Down` blocks, named deterministically (`YYYYMMDDHHMMSS_short_description.sql`).
   - Use `-- +goose StatementBegin` / `-- +goose StatementEnd` around PL/pgSQL functions and triggers, and `-- +goose NO TRANSACTION` strictly for DDL that cannot run in a transaction (such as `CREATE INDEX CONCURRENTLY`).
   - Never edit or delete a migration file that has already been applied to staging or production; author a new forward migration instead.
2. **Execution & CI Verification:**
   - Run `goose up` as a dedicated pre-deploy release command using the migrator DB role (never inside HTTP server startup).
   - Set explicit `SET lock_timeout = '5s';` inside production DDL migrations so a long-running query never queues up blocked application traffic behind an `ALTER TABLE`.
   - Verify clean up-migration from an empty database (and down/up smoke test where reversible) in CI on every PR modifying `db/migrations/`.

<!-- checklist -->
- [ ] Every Goose migration has explicit `-- +goose Up` / `-- +goose Down` blocks and never mutates previously deployed migration files
- [ ] `goose up` executes as an explicit pre-deploy step using the migrator role (never during HTTP server startup) with `lock_timeout` guards
- [ ] CI tests clean migration execution from an empty database on every schema PR
