---
id: database/migration/dbmate
domain: database
group: migration
title: dbmate (Language-Agnostic SQL Migrations)
description: Language-agnostic SQL migration workflow using dbmate with committed schema.sql snapshot and pre-deploy execution across Go, Node, Python, or Rust
order: 52
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - db:sql
conflicts:
  - database/migration/goose
  - database/migration/golang-migrate
  - database/migration/prisma-migrate
  - database/migration/typeorm-migration
  - database/migration/drizzle-kit
  - database/migration/alembic
  - database/migration/sqlx-migrate
  - database/migration/atlas
---

## Schema Migration Tool: `dbmate`

Use **`dbmate`** for clean, language-agnostic SQL migrations usable across Go, Node.js, Python, Rust, or polyglot repositories:

1. **Migration Format & `schema.sql` Snapshot:**
   - Author timestamped SQL files under `db/migrations/` using `-- migrate:up` and `-- migrate:down` markers (adding `-- migrate:up transaction:false` only when statements like `CREATE INDEX CONCURRENTLY` require non-transactional execution).
   - Commit the generated `db/schema.sql` snapshot after running local migrations so code reviewers and schema tools (`sqlc`, linters) have an authoritative view of the current schema.
   - Never modify a migration already applied to staging or production.
2. **Pre-Deploy Release Execution:**
   - Execute `dbmate --no-dump-schema up` as a dedicated pre-deploy job using the direct migrator connection URL (never during HTTP server boot), guarding DDL with `SET lock_timeout = '5s';`.
   - Run `dbmate up` from a fresh CI database on every migration PR to catch syntax, dependency, or ordering errors early.

<!-- checklist -->
- [ ] Every `dbmate` migration defines `-- migrate:up` / `-- migrate:down`, keeps `db/schema.sql` updated, and never edits deployed files
- [ ] Production deploys execute `dbmate --no-dump-schema up` as a separate pre-deploy step with `lock_timeout` protection
- [ ] CI runs `dbmate up` cleanly against a fresh database on every schema PR
