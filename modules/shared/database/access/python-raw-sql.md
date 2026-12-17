---
id: database/access/python-raw-sql
domain: database
group: access
title: Python Raw Async SQL (psycopg3 / asyncpg)
description: Direct parameterized async SQL in Python using psycopg3 or asyncpg connection pools with explicit column projections, typed row mapping, and transaction context managers
order: 41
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
  - database/access/python-sqlmodel
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
---

## Data Access Layer: Python Raw Async SQL (`psycopg3` / `asyncpg`)

Use direct async SQL drivers (**`psycopg` v3 `AsyncConnectionPool`** or **`asyncpg.Pool`**) when predictable SQL execution plans and minimal ORM overhead are preferred:

1. **Strict Parameterization & Typed Row Mapping:**
   - Bind all query parameters strictly via driver placeholders (`%s` in `psycopg3` or `$1, $2` in `asyncpg`); **never** format SQL statements with Python f-strings, `.format()`, or `%` string interpolation.
   - For dynamic identifiers (table or sort column names), map through a static server-side allowlist (or `psycopg.sql.Identifier` strictly fed from an allowlist).
   - List explicit columns in every `SELECT` (zero `SELECT *`) and map rows immediately into typed dataclasses or Pydantic models inside the repository layer.
2. **Pool Lifecycle & Transaction Boundaries:**
   - Initialize the async connection pool with explicit `min_size`, `max_size`, and command timeout in the app `lifespan` startup hook, and close it cleanly on shutdown.
   - Execute multi-statement writes inside `async with conn.transaction():` and translate PostgreSQL/SQLite constraint exceptions (`UniqueViolation`, `ForeignKeyViolation`) into domain errors inside repositories.

<!-- checklist -->
- [ ] All SQL statements use driver-native parameterized placeholders with explicit column lists (zero f-string SQL interpolation or `SELECT *`)
- [ ] Async connection pool enforces bounded sizing, query timeouts, and clean startup/shutdown in `lifespan`
- [ ] Multi-step mutations run inside `async with conn.transaction():` and translate driver constraint errors to domain errors
