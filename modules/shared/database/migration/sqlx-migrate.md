---
id: database/migration/sqlx-migrate
domain: database
group: migration
title: SQLx Migrate (Rust)
description: Versioned SQLx CLI migrations under migrations/ with reversible .up/.down pairs, pre-deploy execution, and offline .sqlx cache sync
order: 57
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - database/access/rust-sqlx
  - db:sql
conflicts:
  - database/migration/goose
  - database/migration/golang-migrate
  - database/migration/dbmate
  - database/migration/prisma-migrate
  - database/migration/typeorm-migration
  - database/migration/drizzle-kit
  - database/migration/alembic
  - database/migration/atlas
---

## Schema Migration Tool: SQLx Migrate

Manage Rust relational schemas cleanly using **`sqlx-cli`** (`sqlx migrate`) under `migrations/`:

1. **Reversible Migrations & Checksum Immutability:**
   - Create timestamped reversible pairs with `sqlx migrate add -r <description>` (`<ts>_<desc>.up.sql` and `<ts>_<desc>.down.sql`), using `-- no-transaction` only for non-transactional DDL such as `CREATE INDEX CONCURRENTLY`.
   - Remember SQLx verifies SHA-384 checksums of applied migrations in `_sqlx_migrations`: **never** edit an already-deployed migration file (it will immediately break checksum validation on the next deploy).
2. **Pre-Deploy Execution & `.sqlx/` Cache Parity:**
   - Run `sqlx migrate run` (or a dedicated `--migrate` CLI subcommand) strictly as a pre-deploy step using the direct migrator URL rather than running `sqlx::migrate!().run(&pool)` automatically inside multi-instance HTTP server startup.
   - Regenerate and commit `.sqlx/` offline metadata (`cargo sqlx prepare`) whenever a migration modifies queried columns, and verify both `sqlx migrate run` and `SQLX_OFFLINE=true cargo check` in CI.

<!-- checklist -->
- [ ] Migrations use `sqlx migrate add -r` pairs with immutable post-deploy checksums and explicit `lock_timeout` on locking DDL
- [ ] `sqlx migrate run` executes as a dedicated pre-deploy command (not inside multi-replica HTTP server boot)
- [ ] CI verifies fresh `sqlx migrate run` execution and up-to-date `.sqlx/` offline query metadata
