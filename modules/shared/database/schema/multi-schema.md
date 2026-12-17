---
id: database/schema/multi-schema
domain: database
group: schema
title: Multi-Schema (Domain-Separated Namespaces)
description: Strict domain-partitioned relational schemas (auth, billing, core, audit) with explicit schema-qualified SQL and controlled cross-schema grants
order: 71
disciplines:
  - shared
min_level: L4
max_level: L4
requires:
  - db:sql
conflicts:
  - database/schema/single-schema
  - database/engine/sqlite-local
  - database/engine/turso-libsql
  - database/engine/mongodb
---

## Schema Organization: Multi-Schema (Domain-Separated Namespaces)

Partition database objects into explicit domain schemas (`auth`, `billing`, `catalog`, `audit`) to enforce structural isolation inside a shared cluster:

1. **Schema-Qualified References & Zero Implicit `public` Dumping:**
   - Create dedicated schemas per bounded domain in initial migrations and keep `public` empty (or restricted exclusively to shared PostgreSQL extensions like `citext`/`pg_trgm`).
   - Always write explicit schema-qualified table names (`billing.invoices`, `auth.sessions`) in migrations, `sqlc`/ORM mappings, and queries so behavior never depends on ambiguous `search_path` ordering.
2. **Cross-Schema Discipline & Migration Compatibility:**
   - Pair domain schemas with least-privilege role grants (`USAGE` + DML only on owned schemas) so one module cannot accidentally mutate another domain's tables.
   - Avoid tight cross-schema foreign keys across independently evolving modules unless explicitly recorded in `DATABASE_SPEC.md` and `docs/adr/`.
   - Note that multi-schema here means **bounded-context schemas**; avoid "1 PostgreSQL schema per customer tenant" beyond a few hundred tenants due to catalog bloat and migration fan-out complexity (prefer shared-schema RLS for high tenant counts).

<!-- checklist -->
- [ ] Every domain owns an explicit schema (`auth.*`, `billing.*`, `audit.*`) and queries use explicit schema-qualified names
- [ ] Extensions stay isolated from business schemas and cross-schema grants/FK boundaries follow documented ownership rules
