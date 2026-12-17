---
id: database/access/go-raw-sql
domain: database
group: access
title: Go Raw SQL (pgx / database/sql)
description: Direct parameterized SQL execution in Go using pgxpool or database/sql with strict row closing, explicit scans, and centralized repository error mapping
order: 33
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - lang:go
  - db:sql
conflicts:
  - database/access/go-sqlc
  - database/access/go-gorm
  - database/access/go-ent
  - database/access/go-query-builder
  - database/access/node-prisma
  - database/access/node-drizzle
  - database/access/node-typeorm
  - database/access/node-kysely-raw
  - database/access/python-sqlalchemy-async
  - database/access/python-sqlmodel
  - database/access/python-raw-sql
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
---

## Data Access Layer: Go Raw SQL (`pgx` / `database/sql`)

Use direct parameterized SQL in Go when maximum control over SQL plans and minimal tooling footprint are desired:

1. **Strict Parameterization & Safe Scanning:**
   - Bind all dynamic values strictly via placeholders (`$1, $2` for PostgreSQL or `?` for SQLite/MySQL); **never** construct SQL clauses by concatenating user inputs.
   - Enumerate explicit column lists in every `SELECT` statement (zero `SELECT *`) so positional `rows.Scan(...)` never shifts silently after a migration.
   - Always call `defer rows.Close()` immediately after checking the query error, and **always check `rows.Err()`** after the `for rows.Next()` loop finishes.
2. **Transaction Helper & Error Translation:**
   - Centralize a `WithinTx(ctx, fn)` helper executing `BeginTx` -> `defer tx.Rollback(ctx)` -> `fn(tx)` -> `tx.Commit(ctx)` so rollback semantics are consistent everywhere.
   - Always pass `ctx` into `QueryContext` / `ExecContext` / `pgx` methods, and map `sql.ErrNoRows` / `pgx.ErrNoRows` and driver constraint codes into domain errors inside repositories.

<!-- checklist -->
- [ ] All raw SQL queries use parameterized placeholders with explicit column lists (no `SELECT *`, no user string interpolation)
- [ ] Every `rows` handle calls `defer rows.Close()` and checks `rows.Err()` after iteration
- [ ] Multi-step writes share a `WithinTx` helper and map driver errors (`ErrNoRows`, unique/FK violations) into domain errors
