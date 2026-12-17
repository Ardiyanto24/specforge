---
id: database/isolation/rls
domain: database
group: isolation
title: PostgreSQL Row-Level Security (RLS)
description: Database-enforced row isolation via PostgreSQL ENABLE/FORCE ROW LEVEL SECURITY, transaction-scoped SET LOCAL tenant context, and negative cross-tenant tests
order: 62
disciplines:
  - shared
min_level: L4
max_level: L4
provides:
  - tenant:isolation
requires:
  - db:postgres
conflicts:
  - database/isolation/single-role
  - database/isolation/multi-role
  - database/engine/sqlite-local
  - database/engine/turso-libsql
  - database/engine/mysql-mariadb
  - database/engine/mongodb
---

<!-- target: database -->
## Access & Role Isolation: PostgreSQL Row-Level Security (RLS)

Enforce tenant and ownership boundaries inside PostgreSQL itself so a forgotten `WHERE tenant_id = $1` clause in application code cannot leak another customer's data:

1. **Mandatory `ENABLE` + `FORCE` & Non-Bypass Runtime Role:**
   - Enable RLS on every tenant-scoped table (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY; ALTER TABLE ... FORCE ROW LEVEL SECURITY;`).
   - Connect runtime services using a dedicated role created with **`NOBYPASSRLS`** (never `superuser` or `BYPASSRLS`).
   - Author explicit, fail-closed `USING (...)` (reads/updates/deletes) and `WITH CHECK (...)` (inserts/updates) policies comparing `tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid` so an unset session variable returns zero rows instead of throwing or leaking data.
2. **Indexing & Performance Hygiene:**
   - Place `tenant_id` as the leading column in composite B-tree indexes (`(tenant_id, created_at DESC)`, `(tenant_id, id)`) on every RLS-protected table so policies remain index-friendly.

<!-- checklist -->
- [ ] Every tenant-scoped table enables and forces RLS (`ENABLE` + `FORCE ROW LEVEL SECURITY`) with fail-closed `USING` and `WITH CHECK` policies
- [ ] Runtime DB role is strictly `NOBYPASSRLS` and all RLS-protected tables index `tenant_id` cleanly

<!-- target: backend -->
## RLS Transaction Context Propagation (Backend)

1. **Pool-Safe `SET LOCAL` Per Transaction:**
   - **Red line:** Never use session-level `SET app.current_tenant_id = ...` on pooled connections (PgBouncer/pgxpool), because pooled sessions get reused across tenants.
   - Always wrap tenant-scoped DB operations inside a transaction helper (`WithTenantTx(ctx, tenantID, fn)`) that executes `SELECT set_config('app.current_tenant_id', $1, true)` (`is_local = true` / `SET LOCAL`) as the very first statement before any query runs.
   - Verify with automated cross-tenant negative integration tests that querying Tenant B's ID inside Tenant A's `WithTenantTx` (and with an unset tenant context) returns zero rows / fails closed.

<!-- checklist -->
- [ ] Backend sets `app.current_tenant_id` strictly with transaction-local `set_config(..., true)` inside a `WithTenantTx` helper (never session-wide `SET`)
- [ ] Automated negative tests prove Tenant A and unset-context queries cannot read or mutate Tenant B rows
