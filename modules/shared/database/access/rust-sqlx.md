---
id: database/access/rust-sqlx
domain: database
group: access
title: Rust SQLx (Compile-Time Checked Async SQL)
description: Async compile-time verified SQL in Rust using SQLx pools, query_as! macros with offline .sqlx cache, explicit transactions, and typed error mapping
order: 42
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - lang:rust
  - db:sql
conflicts:
  - database/access/go-sqlc
  - database/access/go-gorm
  - database/access/go-ent
  - database/access/go-raw-sql
  - database/access/go-query-builder
  - database/access/node-prisma
  - database/access/node-drizzle
  - database/access/node-typeorm
  - database/access/node-kysely-raw
  - database/access/python-sqlalchemy-async
  - database/access/python-sqlmodel
  - database/access/python-raw-sql
  - database/access/rust-sea-orm
---

## Data Access Layer: Rust SQLx

Use **SQLx** (`sqlx`) with compile-time SQL verification and explicit async pool controls for high-performance, zero-ORM Rust persistence:

1. **Compile-Time Checked Queries & Offline CI Cache:**
   - Prefer `sqlx::query_as!` / `sqlx::query!` macros with explicit column lists (zero `SELECT *`) so schema drift fails `cargo check` at compile time.
   - Commit the offline query metadata directory (`.sqlx/` generated via `cargo sqlx prepare`) so Docker builds and CI pipelines compile reliably with `SQLX_OFFLINE=true` without needing a live database during image build.
   - When dynamic `WHERE` filters are required, use `sqlx::QueryBuilder` with `.push_bind(...)` (never `format!` with untrusted strings) and a static enum allowlist for `ORDER BY` columns.
2. **Pool Configuration, Transactions & Error Translation:**
   - Configure `PgPoolOptions` / `SqlitePoolOptions` with explicit `max_connections`, `acquire_timeout`, `idle_timeout`, and `max_lifetime`, and call `pool.close().await` during graceful shutdown.
   - Wrap multi-step mutations in `let mut tx = pool.begin().await?;` ... `tx.commit().await?;` (relying on drop-rollback on early `?` returns) and translate `sqlx::Error::RowNotFound` and `DatabaseError::code()` (`23505`, `23503`) into domain errors inside repositories.

<!-- checklist -->
- [ ] Queries use `sqlx::query_as!`/`query!` with explicit column lists and committed `.sqlx/` offline cache verified in CI
- [ ] Pool options set explicit `max_connections`, `acquire_timeout`, and `pool.close().await` on shutdown
- [ ] Multi-statement mutations use `pool.begin().await?` transactions and translate `RowNotFound` and constraint error codes to domain errors
