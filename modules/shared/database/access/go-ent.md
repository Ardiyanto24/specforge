---
id: database/access/go-ent
domain: database
group: access
title: Go Ent (Entity Framework)
description: Schema-as-code type-safe Go entity framework using committed ent generate code, versioned Atlas/SQL migrations, and explicit eager edge loading
order: 32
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

## Data Access Layer: Go Ent

Use **Ent** (`entgo.io/ent`) for type-safe graph/relational persistence in Go while keeping generated entity code isolated inside repositories:

1. **Schema-as-Code & Versioned Migrations:**
   - Define entities cleanly under `ent/schema/` with explicit field types, indexes, immutability (`Immutable()` on IDs and `created_at`), and `Sensitive()` on secret columns (`password_hash`, tokens) so they are excluded from logs and JSON serialization.
   - **Never** run `client.Schema.Create(ctx)` on startup in staging or production; generate and review versioned SQL migrations (`atlas migrate diff` or dedicated migration files) and verify `go generate ./ent && git diff --exit-code` in CI.
2. **Anti-N+1 Eager Loading & Transaction Discipline:**
   - Always load required edges explicitly via `.With<Edge>()` with pagination/limits instead of traversing edges inside loops.
   - Wrap multi-entity mutations in `client.Tx(ctx)` with `defer tx.Rollback()` and `tx.Commit()`, and map `ent.IsNotFound(err)` / `ent.IsConstraintError(err)` into domain errors inside repository wrappers so Ent types never leak into HTTP handlers.

<!-- checklist -->
- [ ] Ent schemas mark secret fields `.Sensitive()`, generated code is committed with zero CI drift, and `Schema.Create` is forbidden in staging/prod
- [ ] Repositories wrap Ent queries with explicit `.With<Edge>()` eager loading, `client.Tx(ctx)` transactions, and domain error translation
