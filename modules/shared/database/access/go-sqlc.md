---
id: database/access/go-sqlc
domain: database
group: access
title: Go sqlc + pgx
description: Compile-time type-safe SQL-first data access layer in Go using sqlc code generation and pgx/v5 with explicit column lists and WithTx transactions
order: 30
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - lang:go
  - db:sql
conflicts:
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
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
---

<!-- target: database -->
## Data Access Layer: Go `sqlc` (SQL-First)

1. **Query Organization & Explicit Columns:**
   - Store SQL query files under `db/queries/{module}/*.sql` with clear `sqlc` annotations (`-- name: GetOrderByID :one`, `:many`, `:exec`, `:execrows`).
   - **Never** write `SELECT *` in production queries; enumerate explicit column lists so schema additions cannot silently break row mapping or leak sensitive columns (`password_hash`, `secret_enc`).
   - Configure `sqlc.yaml` with explicit Go type overrides (`uuid.UUID`, `time.Time` in UTC, `int64` / `decimal.Decimal` for money) and consistent nullable pointer/wrapper mappings.
2. **Generated Code Hygiene:**
   - Commit generated `sqlc` packages cleanly and never hand-edit generated files. Verify `sqlc generate && git diff --exit-code` in CI.

<!-- checklist -->
- [ ] All `sqlc` queries live in `db/queries/{module}/` with explicit column lists (zero `SELECT *`)
- [ ] Generated `sqlc` code is committed without manual edits and checked for zero drift in CI

<!-- target: backend -->
## Go Backend Integration: `sqlc` + `pgx/v5`

1. **Repository Wrapping & Transactional `WithTx`:**
   - Wrap generated `Queries` inside module repositories (`repository.go`) rather than calling `sqlc` directly from HTTP handlers.
   - Run multi-statement mutations inside `pool.BeginTx(ctx, pgx.TxOptions{})`, instantiate `q.WithTx(tx)`, `defer tx.Rollback(ctx)`, and `tx.Commit(ctx)` on success.
   - Translate `pgx.ErrNoRows` into domain `ErrNotFound` and `pgconn.PgError` (`23505` unique violation, `23503` FK violation) into structured domain errors inside the repository layer.
2. **Parameterized Queries Only:**
   - Rely strictly on `sqlc` positional parameters (`$1`, `$2`); never build SQL strings with `fmt.Sprintf`.

<!-- checklist -->
- [ ] Repositories wrap `sqlc` with `WithTx` transactions and map `pgx.ErrNoRows` and `pgconn.PgError` codes to domain errors
- [ ] Zero raw SQL string concatenation exists in Go backend persistence code
