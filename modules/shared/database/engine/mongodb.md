---
id: database/engine/mongodb
domain: database
group: engine
title: MongoDB (Document Database)
description: Production MongoDB document modeling with JSON Schema validation, bounded embedded arrays, explicit compound indexes, and operator-injection defense
order: 26
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - db:mongodb
conflicts:
  - database/engine/postgres-vps
  - database/engine/postgres-managed
  - database/engine/sqlite-local
  - database/engine/turso-libsql
  - database/engine/supabase
  - database/engine/mysql-mariadb
  - database/access/go-sqlc
  - database/access/go-gorm
  - database/access/go-ent
  - database/access/go-raw-sql
  - database/access/go-query-builder
  - database/access/node-drizzle
  - database/access/node-kysely-raw
  - database/access/python-sqlalchemy-async
  - database/access/python-sqlmodel
  - database/access/python-raw-sql
  - database/access/rust-sqlx
  - database/access/rust-sea-orm
  - database/migration/goose
  - database/migration/golang-migrate
  - database/migration/dbmate
  - database/migration/drizzle-kit
  - database/migration/alembic
  - database/migration/sqlx-migrate
  - database/migration/atlas
  - database/isolation/rls
  - database/addons/pgvector
  - database/schema/multi-schema
  - database/timestamp/db-trigger
  - backend/jobs/db-backed-queue
  - database/addons/connection-pooler
---

## Database Engine: MongoDB (Document Database)

Apply strict document schema discipline so schema flexibility never degrades into corrupt records, unbounded documents, or NoSQL injection:

1. **Schema Validation, Bounded Documents & Exact Money:**
   - Enforce collection-level **MongoDB JSON Schema `$jsonSchema` validators** alongside application-layer schema validation, and version every index and data-backfill migration in source control (`migrate-mongo` or versioned migration scripts).
   - **Never** embed unbounded growing arrays (logs, comments, order history) inside a single document (16 MB BSON limit and write amplification); move high-cardinality child records to their own indexed collection.
   - Store monetary values as `Decimal128` or minor-unit `Int64` integers (never binary `Double` floats).
2. **NoSQL Operator Injection Defense & Query Discipline:**
   - **Red line:** Never pass raw unvalidated HTTP request objects directly into `find()`, `updateOne()`, or aggregation pipelines; validate and explicitly project allowed fields to block `$gt`, `$ne`, `$where`, and `$regex` operator injection.
   - Define explicit compound indexes aligned with the ESR rule (Equality, Sort, Range) and verify hot queries via `.explain("executionStats")` to eliminate `COLLSCAN` on production collections.

<!-- level: L3+ -->
3. **Replica Set Transactions & Durability (L3+):**
   - Run MongoDB as a Replica Set (never a standalone node in production) so multi-document ACID transactions, `writeConcern: "majority"`, and continuous oplog Point-in-Time Recovery remain available.
<!-- /level -->

<!-- checklist -->
- [ ] Collections enforce `$jsonSchema` validation, versioned index migrations, bounded embedded arrays, and `Int64`/`Decimal128` monetary values
- [ ] Queries explicitly construct filter documents from validated inputs (preventing `$`-operator injection) and eliminate `COLLSCAN` via ESR compound indexes
<!-- level: L3+ -->
- [ ] Production MongoDB runs as a Replica Set with `majority` write concern and automated backup/PITR verification
<!-- /level -->
