---
id: database/access/rust-sea-orm
domain: database
group: access
title: Rust SeaORM (Async)
description: Async Rust ORM built on SeaORM with generated entity models, SeaORM migrations, strict DTO separation, and explicit loader/join anti-N+1 queries
order: 43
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
  - database/access/rust-sqlx
---

## Data Access Layer: Rust SeaORM (Async)

Use **SeaORM** cleanly inside the Rust persistence boundary while keeping generated entities isolated from domain and HTTP layers:

1. **Generated Entities & Strict Boundary Separation:**
   - Generate entity structs cleanly from versioned migrations (`sea-orm-cli generate entity`) and never expose raw SeaORM `Model` or `ActiveModel` structs directly in HTTP request/response handlers (map through dedicated DTOs so secret columns never serialize accidentally).
   - Configure `ConnectOptions` with explicit `max_connections`, `min_connections`, `connect_timeout`, `acquire_timeout`, and `sqlx_logging(false)` in production (logging only structured metrics/errors without raw parameter values).
2. **Anti-N+1 Loading & Transaction Discipline:**
   - Load related records explicitly via `find_with_related`, `load_many`, or custom `FromQueryResult` projection structs rather than issuing `.find_related(...)` inside loops.
   - Wrap multi-table mutations inside `db.transaction::<_, _, DbErr>(|txn| Box::pin(async move { ... })).await` and translate `DbErr::RecordNotFound` and underlying SQL constraint codes into domain errors inside repositories.

<!-- checklist -->
- [ ] SeaORM entities remain confined to repositories (never directly serialized in HTTP responses) and disable raw SQL parameter logging in production
- [ ] Related queries use `find_with_related`/`load_many` or typed projections (zero per-row N+1 loops) and configure explicit `ConnectOptions` pool timeouts
- [ ] Multi-step mutations run inside `db.transaction(...)` and map `DbErr` failures to domain errors
