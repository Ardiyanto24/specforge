---
id: database/migration/atlas
domain: database
group: migration
title: Atlas (Declarative & Versioned Migrations)
description: Language-agnostic Atlas schema workflow with atlas.sum integrity checks, automated destructive-change linting, and versioned pre-deploy execution
order: 58
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - db:sql
conflicts:
  - database/migration/goose
  - database/migration/golang-migrate
  - database/migration/dbmate
  - database/migration/prisma-migrate
  - database/migration/typeorm-migration
  - database/migration/drizzle-kit
  - database/migration/alembic
  - database/migration/sqlx-migrate
---

## Schema Migration Tool: Atlas

Use **Atlas** for language-agnostic, lint-checked versioned schema migrations across Go, Node.js, Python, or Rust backends:

1. **Versioned Migration Directory & `atlas.sum` Integrity:**
   - Maintain a committed `atlas.hcl` configuration and versioned SQL migration directory (`db/migrations/`) with an up-to-date `atlas.sum` integrity hash file.
   - Generate changes via `atlas migrate diff <name> --env local` (comparing desired HCL/SQL/ORM schema against the migration directory via a dev database), review the generated SQL carefully, and never modify already-deployed files.
2. **Automated Migration Linting & Pre-Deploy Apply:**
   - Run `atlas migrate validate` and `atlas migrate lint --env ci` in CI to detect destructive drops, backwards-incompatible changes, missing foreign-key indexes, or hash drift before merge.
   - Apply migrations strictly as an isolated pre-deploy step via `atlas migrate apply --env prod` using the direct migrator DB role (never inside HTTP server boot).

<!-- checklist -->
- [ ] `atlas.hcl`, `db/migrations/*.sql`, and `atlas.sum` are committed with zero manual edits to deployed migrations
- [ ] CI runs `atlas migrate validate` and `atlas migrate lint` to flag destructive or unsafe DDL before merge
- [ ] Production deploys run `atlas migrate apply` as a dedicated pre-deploy step using the migrator role
