---
id: security/authorization/rbac-basic
domain: security
group: authorization
title: Basic RBAC Authorization
description: Fixed coarse-grained role model (e.g. user, staff, admin) with centralized route/service guards and server-side resource ownership checks
order: 30
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/authorization/rbac-granular
  - security/authorization/abac-tenant-isolated
---

## Authorization Model: Basic RBAC

Use a small, fixed set of domain roles (such as `user`, `staff`, `admin`) documented in `SECURITY_SPEC.md` with clear, centralized enforcement:

1. **Centralized Role Guard Middleware:**
   - Declare required roles explicitly at every route or service entry point using a shared authorization guard (never ad-hoc string comparisons scattered across handlers).
   - Keep the role enum small and canonical; avoid inventing undocumented ad-hoc role strings in code.
2. **Mandatory Ownership Check (Anti-IDOR):**
   - Passing a role check (e.g. `role == "user"`) is **never** sufficient to access a specific record. Always verify `record.owner_id == actor.user_id` inside the service or SQL query unless the actor holds an explicitly authorized administrative role.
3. **Safe Privilege Transitions:**
   - Prevent self-escalation: reject any user-profile update payload attempting to set `role`, `is_admin`, or `permissions`, and allow role changes only via dedicated admin endpoints that verify the caller's role from authoritative server-side state.

<!-- checklist -->
- [ ] Every protected route declares explicit allowed roles via centralized authorization guards matching `SECURITY_SPEC.md`
- [ ] Non-admin resource reads and writes enforce server-side ownership checks (`owner_id == actor.user_id`) to prevent IDOR
- [ ] Public profile/account update DTOs exclude role fields so users cannot self-escalate privileges
