---
id: database/access/python-sqlmodel
domain: database
group: access
title: Python SQLModel (Async)
description: Typed Python persistence with SQLModel separating table=True DB models from public API schemas, using async SQLAlchemy sessions and versioned migrations
order: 40
disciplines:
  - shared
min_level: L2
max_level: L4
requires:
  - lang:python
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
  - database/access/python-raw-sql
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
---

## Data Access Layer: Python SQLModel (Async)

Use **SQLModel** cleanly with FastAPI/Python by strictly separating database table classes from public API request/response schemas:

1. **Strict Table vs API Schema Separation:**
   - **Red line:** Never pass a `SQLModel(..., table=True)` model directly as a FastAPI request body or raw `response_model` when the table includes internal fields (`password_hash`, `role`, `is_active`, `tenant_id`). Define dedicated `Create`, `Update`, and `Public` schema models without `table=True`.
   - Use SQLAlchemy's `AsyncEngine` (`asyncpg`/`aiosqlite`) + `AsyncSession` (`expire_on_commit=False`) scoped per request and disposed cleanly on shutdown.
2. **Migration & Query Discipline:**
   - Never run `SQLModel.metadata.create_all(engine)` in staging or production; manage all schema evolution through versioned migrations (`Alembic`, `dbmate`, or `Atlas`).
   - Load relationships explicitly via `selectinload`/`joinedload` (avoiding implicit lazy-loads under async), wrap multi-step writes in `async with session.begin():`, and translate `IntegrityError` into typed domain errors inside repositories.

<!-- checklist -->
- [ ] `table=True` SQLModel classes are never exposed directly as untrusted request bodies or raw API responses; separate `Create`/`Update`/`Public` schemas are used
- [ ] Async sessions enforce `expire_on_commit=False`, explicit eager loading, `async with session.begin():` transactions, and clean engine disposal on shutdown
- [ ] `SQLModel.metadata.create_all` is disabled outside local throwaway tests in favor of versioned migrations
