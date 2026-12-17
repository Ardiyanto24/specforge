---
id: database/access/go-query-builder
domain: database
group: access
title: Go Query Builder (Squirrel / Jet / Bob)
description: Composable parameterized Go SQL query builder (Squirrel, go-jet, or Bob) for dynamic filtering and sorting with strict identifier allowlists
order: 34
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
  - database/access/go-raw-sql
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

## Data Access Layer: Go Query Builder (Squirrel / Jet / Bob)

Use a composable Go SQL query builder (**Squirrel**, **go-jet**, or **Bob**) when endpoints require dynamic multi-field filters without sacrificing SQL transparency:

1. **Safe Dynamic Filtering & Identifier Allowlists:**
   - Configure the dialect placeholder format once (`sq.StatementBuilder.PlaceholderFormat(sq.Dollar)` for PostgreSQL) and pass all filter values strictly as bound parameters.
   - **Red line:** Query builders do not protect column names or `ORDER BY` clauses from SQL injection. Map client sort/filter keys through an explicit server-side `switch` or static allowlist map (`"created_at" -> "orders.created_at"`).
   - Enumerate explicit `SELECT` columns and always inspect the `(sql, args, err)` returned by `.ToSql()` before executing.
2. **Resource & Transaction Hygiene:**
   - Always pass `ctx`, close result sets with `defer rows.Close()`, check `rows.Err()`, execute multi-statement writes in `BeginTx` transactions, and keep builder imports strictly inside `repository` packages.

<!-- checklist -->
- [ ] Dynamic `ORDER BY`, filter column names, and directions are mapped exclusively through a static server-side allowlist
- [ ] Builder calls verify `.ToSql()` errors, use bound parameters with explicit column lists, close rows, and check `rows.Err()`
- [ ] Query builder dependencies remain confined to repositories with domain error translation
