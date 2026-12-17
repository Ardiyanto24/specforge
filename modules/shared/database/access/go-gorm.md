---
id: database/access/go-gorm
domain: database
group: access
title: Go GORM
description: Pragmatic Go ORM usage with AutoMigrate disabled in production, strict Select projections, explicit Preload anti-N+1, and context propagation
order: 31
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - lang:go
  - db:sql
conflicts:
  - database/access/go-sqlc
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

## Data Access Layer: Go GORM

Use **GORM** strictly inside the repository layer with guardrails that prevent hidden N+1 queries, unsafe zero-value updates, and accidental schema mutations:

1. **No `AutoMigrate` in Production & Strict Model Separation:**
   - **Red line:** Never run `db.AutoMigrate(...)` against staging or production databases; manage all DDL strictly through the project's versioned migration tool.
   - Keep GORM persistence structs separate from HTTP request/response DTOs so internal fields (`PasswordHash`, `DeletedAt`) are never bound from untrusted JSON or returned to clients.
2. **Context, Explicit Projections & Safe Updates:**
   - Always start every query with `db.WithContext(ctx)` so request cancellations and timeouts propagate to the database driver.
   - Use `.Select(...)` with explicit columns on reads and updates (remember GORM ignores Go zero values in struct `.Updates(...)` unless fields are listed in `.Select(...)` or mapped explicitly).
   - Prevent N+1 queries via explicit `.Preload(...)` / `.Joins(...)` with bounded result limits, and never pass unsanitized user input into `Where(fmt.Sprintf(...))` or `Order(userInput)` (allowlist sort columns explicitly).
   - Wrap multi-step writes inside `db.WithContext(ctx).Transaction(func(tx *gorm.DB) error { ... })` and translate `gorm.ErrRecordNotFound` / `gorm.ErrDuplicatedKey` to domain errors in repositories.

<!-- checklist -->
- [ ] `AutoMigrate` is disabled outside local throwaway tests, and GORM models stay separated from HTTP DTOs
- [ ] Every repository call uses `db.WithContext(ctx)`, explicit column/sort allowlists, explicit `Preload`/`Joins` (zero N+1), and `db.Transaction` for multi-table writes
- [ ] `gorm.ErrRecordNotFound` and unique-violation errors are translated into domain errors inside repositories
