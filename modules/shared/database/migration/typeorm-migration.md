---
id: database/migration/typeorm-migration
domain: database
group: migration
title: TypeORM Migrations
description: Versioned TypeORM migration workflow with synchronize disabled, reviewed generated SQL, and separate CLI release execution
order: 54
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - database/access/node-typeorm
  - db:sql
conflicts:
  - database/migration/goose
  - database/migration/golang-migrate
  - database/migration/dbmate
  - database/migration/prisma-migrate
  - database/migration/drizzle-kit
  - database/migration/alembic
  - database/migration/sqlx-migrate
  - database/migration/atlas
---

## Schema Migration Tool: TypeORM Migrations

Manage TypeORM schema evolution through explicit, versioned migration classes rather than runtime entity synchronization:

1. **Reviewed Migrations & Zero Auto-Sync:**
   - Keep `synchronize: false` permanently in `DataSource` configuration and `migrationsRun: false` on HTTP server instances so web workers never race on DDL at startup.
   - Generate draft migrations with `typeorm migration:generate`, review every generated `up()` and `down()` SQL statement carefully (TypeORM can misinterpret column renames as drop+add), and commit the finalized migration file.
   - Never edit a migration class already recorded in the production `migrations` table.
2. **Separate Pre-Deploy Runner & CI Checks:**
   - Execute `typeorm migration:run -d dist/db/data-source.js` as a dedicated pre-deploy command using a direct migrator DB connection with explicit `lock_timeout`.
   - Verify fresh `migration:run` execution in CI on every PR touching entities or migrations.

<!-- checklist -->
- [ ] `synchronize: false` and `migrationsRun: false` are enforced on HTTP server instances
- [ ] Generated TypeORM `up()`/`down()` SQL is reviewed for accidental drop+add column rewrites and never edited after deployment
- [ ] `migration:run` executes as a dedicated pre-deploy step and is verified from scratch in CI
