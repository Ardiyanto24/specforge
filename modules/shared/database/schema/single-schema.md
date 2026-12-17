---
id: database/schema/single-schema
domain: database
group: schema
title: Single Schema (Default Namespace)
description: All application tables housed in one primary relational schema with clear domain table naming prefixes where helpful and minimal cross-schema friction
order: 70
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/schema/multi-schema
---

## Schema Organization: Single Schema

Keep all relational tables in a single primary schema (`public` or a dedicated `app` schema) to maximize tool compatibility and keep migrations straightforward:

1. **Consistent Naming & Logical Ownership:**
   - Avoid naming collisions across growing modules by using clear domain-scoped table names (`billing_invoices`, `billing_payments`, `auth_sessions`) while documenting table ownership per module in `DATABASE_SPEC.md`.
   - Even inside a single schema, respect modular monolith boundaries: do not join or mutate tables owned by another business module directly without an explicit documented contract.
2. **Search Path Hygiene:**
   - Pin explicit `search_path` on roles/functions (especially `SECURITY DEFINER` functions, if any) to prevent schema-shadowing attacks.

<!-- checklist -->
- [ ] Tables live in one schema with collision-free domain-aligned plural `snake_case` names and documented module ownership
- [ ] Database functions and runtime connections use an explicit, safe `search_path`
