---
id: database/access/python-sqlalchemy-async
domain: database
group: access
title: Python SQLAlchemy 2.0 (Async)
description: Async SQLAlchemy 2.0 persistence using asyncpg/aiosqlite, expire_on_commit=False, explicit selectinload/joinedload anti-N+1, and scoped AsyncSession per request
order: 39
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
  - database/access/python-sqlmodel
  - database/access/python-raw-sql
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
---

## Data Access Layer: Python SQLAlchemy 2.0 (Async)

Use **SQLAlchemy 2.0** `AsyncEngine` + `async_sessionmaker` with modern typed `Mapped[...]` models and strict async hygiene:

1. **Async Engine & Session Lifecycle:**
   - Configure `create_async_engine(...)` with `pool_pre_ping=True`, explicit `pool_size` / `max_overflow` / `pool_timeout`, and async drivers (`postgresql+asyncpg` or `sqlite+aiosqlite`). Dispose the engine cleanly in the application `lifespan` shutdown hook (`await engine.dispose()`).
   - Configure `async_sessionmaker(engine, expire_on_commit=False)` and create **one `AsyncSession` per request/unit-of-work**; never share one `AsyncSession` concurrently across parallel `asyncio.gather` tasks.
2. **Preventing Async `MissingGreenlet` & N+1 Queries:**
   - Set default relationships to `lazy="raise"` (or `lazy="raise_on_sql"`) so accidental implicit lazy-loads fail loudly in development/tests instead of triggering hidden N+1 queries or `MissingGreenlet` errors.
   - Eagerly load needed associations explicitly via `.options(selectinload(...))` or `.options(joinedload(...))`, and use `select(...)` SQLAlchemy 2.0 Core/ORM statements (never legacy `session.query()`).
   - Never call `Base.metadata.create_all` in staging/production; manage all DDL via Alembic or versioned SQL migrations, and translate `IntegrityError` / `NoResultFound` to domain errors in repositories.

<!-- checklist -->
- [ ] `AsyncEngine` sets `pool_pre_ping=True`, explicit pool limits, and `await engine.dispose()` on shutdown; `AsyncSession` is never shared across concurrent tasks
- [ ] Models use `Mapped[...]` with `lazy="raise"` and explicit `selectinload`/`joinedload` options (zero legacy `session.query()` or N+1 lazy loads)
- [ ] Schema changes run via versioned migrations (never `create_all` in prod) and `IntegrityError`/`NoResultFound` map to domain errors
