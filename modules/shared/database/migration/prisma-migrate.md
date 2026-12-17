---
id: database/migration/prisma-migrate
domain: database
group: migration
title: Prisma Migrate
description: Prisma Migrate workflow enforcing committed migration SQL review, migrate deploy in production, and banning db push outside local prototyping
order: 53
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - database/access/node-prisma
  - db:sql
conflicts:
  - database/migration/goose
  - database/migration/golang-migrate
  - database/migration/dbmate
  - database/migration/typeorm-migration
  - database/migration/drizzle-kit
  - database/migration/alembic
  - database/migration/sqlx-migrate
  - database/migration/atlas
---

## Schema Migration Tool: Prisma Migrate

Manage Prisma schema changes through committed, human-reviewed SQL migrations under `prisma/migrations/`:

1. **Dev Generation vs Production Deployment:**
   - Generate migrations locally with `pnpm prisma migrate dev --name <slug>` (or `--create-only` when adding custom `CHECK` constraints, partial unique indexes, triggers, or `CREATE INDEX CONCURRENTLY` that Prisma schema DSL cannot express natively).
   - **Red line:** Never run `prisma db push` or `prisma migrate reset` against staging or production databases; deploy strictly via **`pnpm prisma migrate deploy`** as an explicit pre-deploy step using `DIRECT_DATABASE_URL`.
   - Always inspect the generated `migration.sql` in code review before merging to catch destructive `DROP TABLE`/`DROP COLUMN` statements or blocking table rewrites.
2. **Client Sync & CI Drift Guard:**
   - Commit `prisma/migrations/migration_lock.toml` and every migration directory.
   - Verify `pnpm prisma validate`, `pnpm prisma generate`, and clean `prisma migrate deploy` against an ephemeral CI database on every PR.

<!-- checklist -->
- [ ] All schema changes live in reviewed `prisma/migrations/` SQL files with zero `prisma db push` in staging or production
- [ ] Production deploys run `prisma migrate deploy` as an isolated pre-deploy step against `DIRECT_DATABASE_URL`
- [ ] Custom constraints/indexes are added via `--create-only` SQL review and verified cleanly in CI
