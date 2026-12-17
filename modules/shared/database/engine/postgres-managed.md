---
id: database/engine/postgres-managed
domain: database
group: engine
title: PostgreSQL Managed (RDS / Cloud SQL / Neon)
description: Cloud-managed PostgreSQL with enforced TLS, separated pooled vs direct migration URLs, automated PITR, and least-privilege IAM/role access
order: 21
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - db:postgres
  - db:sql
conflicts:
  - database/engine/postgres-vps
  - database/engine/sqlite-local
  - database/engine/turso-libsql
  - database/engine/supabase
  - database/engine/mysql-mariadb
  - database/engine/mongodb
---

## Database Engine: PostgreSQL Managed (RDS / Cloud SQL / Neon)

1. **Dual Connection Strings & TLS Verification:**
   - Maintain distinct environment variables when the provider exposes a pooled endpoint: `DATABASE_URL` (transaction-pooled endpoint for runtime queries) and `DIRECT_DATABASE_URL` (unpooled direct endpoint for schema migrations and `LISTEN/NOTIFY` or advisory locks).
   - Enforce TLS (`sslmode=verify-full` or `verify-ca` with provider root CA bundle) on every connection; never downgrade production connections to `sslmode=disable`.
2. **Least-Privilege Roles & Managed Extensions:**
   - Never run application runtime queries using the provider's master/superuser account (`postgres`/`rds_superuser`). Provision a scoped application role for runtime traffic and a separate migrator role for CI/deploy DDL steps.
   - Enable only provider-supported extensions explicitly in versioned migrations (`citext`, `pg_trgm`, `pg_stat_statements`).

<!-- level: L3+ -->
3. **Deletion Protection, Parameter Groups & Cost Guardrails (L3+):**
   - Enable provider deletion protection, automated daily backups with PITR retention matching `DATABASE_SPEC.md`, private VPC/PrivateLink peering (disabling public IP access where supported), and explicit `statement_timeout` / `idle_in_transaction_session_timeout` in managed parameter groups.
<!-- /level -->

<!-- checklist -->
- [ ] Runtime queries use a least-privilege application role (never the provider superuser) over verified TLS (`verify-ca`/`verify-full`)
- [ ] Direct migration URL (`DIRECT_DATABASE_URL`) is separated from pooled runtime `DATABASE_URL` when using managed pooling
<!-- level: L3+ -->
- [ ] Managed instance enforces deletion protection, private network peering, automated PITR backups, and explicit query timeout parameters
<!-- /level -->
