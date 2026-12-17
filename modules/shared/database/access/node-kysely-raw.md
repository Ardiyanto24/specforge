---
id: database/access/node-kysely-raw
domain: database
group: access
title: Node.js (TS) Kysely / Raw SQL
description: Zero-magic type-safe TypeScript SQL query builder (Kysely) or parameterized pg/postgres.js queries with generated DB types and explicit projections
order: 38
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
  - database/access/node-drizzle
  - database/access/node-typeorm
  - database/access/python-sqlalchemy-async
  - database/access/python-sqlmodel
  - database/access/python-raw-sql
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
---

## Data Access Layer: Node.js (TypeScript) Kysely / Parameterized SQL

Use **Kysely** (or parameterized `pg`/`postgres.js` SQL) for zero-ORM-magic, compile-time checked SQL queries in TypeScript:

1. **Typed Schema Interface & Explicit Projections:**
   - Generate or maintain a strict `Database` TypeScript interface (e.g. via `kysely-codegen` synced after every migration) so column renames and type mismatches fail `tsc --noEmit` immediately.
   - Enumerate explicit `.select([...])` column lists instead of `.selectAll()` on sensitive or wide tables.
   - For dynamic sorting or filtering, map user-supplied keys through a static allowlist before calling `.orderBy(...)`; use `sql` tagged template parameters and forbid `sql.raw` with untrusted inputs.
2. **Transaction Scoping & Shutdown:**
   - Wrap multi-statement mutations inside `db.transaction().execute(async (trx) => { ... })` passing `trx` explicitly into all repository operations inside the boundary.
   - Map database driver error codes (`23505`, `23503`, `NoResultError`) into domain errors inside repositories and call `db.destroy()` during graceful shutdown.

<!-- checklist -->
- [ ] Kysely `Database` types stay synchronized with versioned migrations and pass strict TypeScript checks
- [ ] Queries use explicit `.select([...])` column lists, parameterized `sql` templates, and allowlisted dynamic sort columns
- [ ] Multi-step mutations execute inside `db.transaction().execute(...)` and `db.destroy()` closes pools cleanly on shutdown
