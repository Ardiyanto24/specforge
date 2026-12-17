---
id: database/access/node-prisma
domain: database
group: access
title: Node.js (TS) Prisma ORM
description: Type-safe TypeScript Prisma Client discipline with singleton lifecycle, strict select projections, interactive transactions, and anti-N+1 query control
order: 35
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
  - database/access/node-drizzle
  - database/access/node-typeorm
  - database/access/node-kysely-raw
  - database/access/python-sqlalchemy-async
  - database/access/python-sqlmodel
  - database/access/python-raw-sql
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
---

## Data Access Layer: Node.js (TypeScript) Prisma ORM

Use **Prisma** with strict TypeScript projections and clean lifecycle discipline inside repository modules:

1. **Singleton Client & Projection Hygiene:**
   - Instantiate a single shared `PrismaClient` per process (never `new PrismaClient()` inside request handlers or functions) and call `prisma.$disconnect()` during graceful shutdown.
   - Always use explicit `select` or `omit` on queries touching sensitive tables (`users`, `sessions`, `apiKeys`) so `passwordHash` or token hashes are never hydrated into response DTOs.
   - Map `schema.prisma` names with `@map("snake_case")` and `@@map("plural_table")` so database tables stay `snake_case` while TypeScript code remains idiomatic `camelCase`.
2. **Transactions, Raw SQL Safety & Error Translation:**
   - Group multi-table writes inside `prisma.$transaction(async (tx) => { ... })` with explicit timeout bounds (`maxWait`, `timeout`), avoiding slow external HTTP calls inside an open transaction.
   - When using raw SQL for complex queries, use tagged template `prisma.$queryRaw` (parameterized) and **forbid** `prisma.$queryRawUnsafe` with interpolated user strings.
   - Translate `Prisma.PrismaClientKnownRequestError` codes (`P2002` unique conflict, `P2025` not found, `P2003` FK violation) into domain errors inside repositories.

<!-- checklist -->
- [ ] A single shared `PrismaClient` instance is reused across the process and disconnected on shutdown
- [ ] Queries use explicit `select`/`omit` projections for sensitive tables, avoid `$queryRawUnsafe`, and translate Prisma `P2002`/`P2025`/`P2003` codes into domain errors
- [ ] Multi-step mutations execute inside bounded `prisma.$transaction(...)` blocks with zero external network I/O held open inside the transaction
