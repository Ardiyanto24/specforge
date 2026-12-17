---
id: database/access/node-drizzle
domain: database
group: access
title: Node.js (TS) Drizzle ORM
description: Lightweight SQL-like TypeScript Drizzle ORM with modular schema definitions, zero heavy runtime overhead, strict column projections, and parameterized sql templates
order: 36
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - lang:node
  - db:sql
conflicts:
  - database/access/go-sqlc
  - database/access/go-gorm
  - database/access/go-ent
  - database/access/go-raw-sql
  - database/access/go-query-builder
  - database/access/node-prisma
  - database/access/node-typeorm
  - database/access/node-kysely-raw
  - database/access/python-sqlalchemy-async
  - database/access/python-sqlmodel
  - database/access/python-raw-sql
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
---

## Data Access Layer: Node.js (TypeScript) Drizzle ORM

Use **Drizzle ORM** for lightweight, SQL-transparent, edge- and Node-compatible persistence with end-to-end TypeScript inference:

1. **Modular Schema & Explicit Projections:**
   - Organize table definitions by domain under `src/db/schema/*.ts` with `snake_case` SQL column names, explicit indexes, foreign keys, and `CHECK` constraints matching `DATABASE_SPEC.md`.
   - Prefer explicit column selection (`db.select({ id: users.id, email: users.email })`) over full-row fetches on tables containing credentials or large `jsonb` blobs.
   - Use Drizzle's parameterized `sql` template tag for custom expressions and **forbid** `sql.raw(...)` with any untrusted user input.
2. **Transactions & Pool Discipline:**
   - Wrap multi-query writes in `db.transaction(async (tx) => { ... })` and pass `tx` explicitly to helper repository functions.
   - Keep external HTTP calls outside open DB transactions, close underlying pools (`pg.Pool` / `postgres.js` / LibSQL client) on graceful shutdown, and translate driver constraint errors (`23505`, `23503`, `SQLITE_CONSTRAINT`) to domain errors inside repositories.

<!-- checklist -->
- [ ] Drizzle schema files live under `src/db/schema/` with explicit indexes, foreign keys, and `CHECK` constraints
- [ ] Queries use explicit column selections on sensitive tables and never pass untrusted input into `sql.raw()`
- [ ] Multi-table writes use `db.transaction(...)`, avoid external I/O inside transactions, and map driver errors to domain errors
