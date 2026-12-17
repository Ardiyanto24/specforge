---
id: database/access/node-typeorm
domain: database
group: access
title: Node.js (TS) TypeORM
description: TypeORM repository discipline enforcing synchronize=false in production, explicit QueryBuilder parameterization, strict select guards, and DataSource transactions
order: 37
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
  - database/access/node-kysely-raw
  - database/access/python-sqlalchemy-async
  - database/access/python-sqlmodel
  - database/access/python-raw-sql
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
---

## Data Access Layer: Node.js (TypeScript) TypeORM

Use **TypeORM** safely with strict runtime protections against accidental schema mutation, lazy-loading N+1 storms, and entity leakage:

1. **Mandatory `synchronize: false` & Safe Entity Design:**
   - **Red line:** Hard-code `synchronize: false` on `DataSource` outside throwaway local unit tests so TypeORM can never silently drop or alter staging/production tables on boot.
   - Mark sensitive columns with `@Column({ select: false })` (`passwordHash`, `secretKey`) and map TypeORM entities into explicit DTOs before returning HTTP responses.
   - Avoid implicit `eager: true` cascades on deep relation graphs; load only needed associations explicitly via `relations` or `createQueryBuilder(...).leftJoinAndSelect(...)`.
2. **Parameterized QueryBuilder & Transactions:**
   - Always bind QueryBuilder values through named parameters (`.where("order.status = :status", { status })`); never interpolate strings into `.where(...)` or `.orderBy(...)` without a static column allowlist.
   - Execute multi-entity writes inside `dataSource.transaction(async (manager) => { ... })` using `manager` exclusively inside the callback, and call `dataSource.destroy()` on graceful shutdown.

<!-- checklist -->
- [ ] `DataSource` enforces `synchronize: false`, sensitive columns use `select: false`, and entities are mapped to explicit response DTOs
- [ ] QueryBuilder uses named parameters with allowlisted sort columns and avoids implicit deep `eager: true` relation cascades
- [ ] Multi-step mutations run inside `dataSource.transaction(manager => ...)` and `dataSource.destroy()` runs on shutdown
