---
id: database/isolation/single-role
domain: database
group: isolation
title: Single Runtime Role (Least-Privilege App Role)
description: Dedicated non-superuser application DB role for runtime CRUD separated from a higher-privilege migrator role used solely during deploy migrations
order: 60
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/isolation/multi-role
  - database/isolation/rls
---

## Access & Role Isolation: Single Runtime Role

Keep role operations simple while still preventing runtime application traffic from holding database superuser or DDL privileges:

1. **Runtime Role vs Migrator Role Split:**
   - Provision a dedicated non-superuser runtime role (`app_runtime`) granted only DML privileges (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `USAGE` on sequences) on application tables.
   - Reserve `CREATE`/`ALTER`/`DROP` DDL ownership strictly for a separate migrator role (`app_migrator`) used exclusively by the pre-deploy migration runner.
   - **Red line:** Never configure `DATABASE_URL` in staging or production with `postgres`, `root`, or cloud superuser credentials.
2. **Audit Table Protection:**
   - Even with a single runtime role, explicitly `REVOKE UPDATE, DELETE, TRUNCATE` on append-only audit or financial ledger tables if those tables exist.

<!-- checklist -->
- [ ] Runtime application traffic connects as a non-superuser role with DML-only privileges (no DDL `CREATE`/`ALTER`/`DROP`)
- [ ] Schema migrations execute under a separate migrator credential restricted to deploy jobs
