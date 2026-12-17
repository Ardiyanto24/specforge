---
id: database/tenancy/single-tenant
domain: database
group: tenancy
title: Single-Tenant Data Model
description: Single-organization or B2C user-owned data model enforcing strict owner user_id scoping without multi-organization tenant partitioning overhead
order: 80
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/tenancy/multi-tenant
---

## Tenancy Model: Single-Tenant

Use a clean single-tenant schema for consumer B2C apps, single-company internal tools, or dedicated single-customer deployments:

1. **User-Ownership Scoping (Anti-IDOR):**
   - Even without organization-level multi-tenancy, every user-owned resource (`orders`, `profiles`, `documents`) must carry a `user_id` (or explicit resource ACL table) and enforce ownership checks in server-side queries (`WHERE id = $1 AND user_id = $2`) using the authenticated session subject, never a client-supplied `user_id`.
2. **Clean Upgrade Seam:**
   - Do not add speculative `tenant_id` columns on every table "just in case"; if B2B multi-organization requirements arise later, plan the migration explicitly via `specforge reconfigure` with the `multi-tenant-isolation` capability.

<!-- checklist -->
- [ ] User-owned tables enforce server-side `user_id` ownership predicates derived strictly from the authenticated session (preventing IDOR)
- [ ] Schema remains clean without unused speculative multi-tenant columns
