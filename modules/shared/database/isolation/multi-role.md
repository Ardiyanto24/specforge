---
id: database/isolation/multi-role
domain: database
group: isolation
title: Multi-Role Service Isolation (svc_*)
description: Fine-grained per-service or per-module DB roles (svc_*, app_readonly, app_migrator) enforcing least-privilege schema and table ownership at the DB layer
order: 61
disciplines:
  - shared
min_level: L4
max_level: L4
provides:
  - tenant:isolation
requires:
  - db:sql
conflicts:
  - database/isolation/single-role
  - database/isolation/rls
  - database/engine/sqlite-local
  - database/engine/turso-libsql
---

## Access & Role Isolation: Multi-Role (`svc_*`)

Enforce strict database-level blast-radius containment by granting each service, domain boundary, or workload class its own database role:

1. **Role Matrix & Default-Deny Grants:**
   - Revoke default `PUBLIC` schema/table privileges (`REVOKE ALL ON SCHEMA public FROM PUBLIC;`).
   - Provision explicit roles per boundary:
     - `app_migrator` (owns schemas/tables, used exclusively by pre-deploy migration jobs)
     - `svc_<domain>` (write access strictly to tables owned by `<domain>`; read-only grants on explicitly approved cross-domain views if needed)
     - `svc_readonly` / `svc_analytics` (strict `SELECT`-only role with lower `statement_timeout` for reporting/exports)
   - Use `ALTER DEFAULT PRIVILEGES FOR ROLE app_migrator IN SCHEMA ...` inside migrations so newly created tables inherit least-privilege grants automatically without manual drift.
2. **Per-Role Resource Guardrails & Credential Rotation:**
   - Assign role-specific `statement_timeout`, `idle_in_transaction_session_timeout`, and connection limits (`ALTER ROLE svc_analytics CONNECTION LIMIT 10;`) so a heavy analytics query can never starve core transactional writes.
   - Manage each role's credentials independently via secrets management with zero shared passwords across roles.

<!-- checklist -->
- [ ] Default `PUBLIC` privileges are revoked and each service/workload connects with a scoped `svc_*` role matching its exact table ownership
- [ ] Migrations define `ALTER DEFAULT PRIVILEGES` for `app_migrator` and enforce per-role `statement_timeout` and connection limits
- [ ] Runtime credentials are isolated per role with no superuser or DDL grants assigned to service accounts
