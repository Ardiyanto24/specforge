---
id: security/authorization/rbac-granular
domain: security
group: authorization
title: Granular Permission RBAC
description: Fine-grained capability-based RBAC (resource:action permissions mapped to roles) with centralized policy evaluation and strict privilege-escalation guards
order: 31
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/authorization/rbac-basic
  - security/authorization/abac-tenant-isolated
---

## Authorization Model: Granular Permission RBAC

Decouple authorization checks from static role names by authorizing against fine-grained `resource:action` permissions (for example `orders:read`, `orders:refund`, `users:invite`, `reports:export`):

1. **Permission-First Policy Enforcement:**
   - Check explicit permissions (`can(actor, "orders:refund", targetOrder)`) inside a single policy module rather than hardcoding role names (`if role === "manager"`) throughout handlers and services.
   - Maintain a canonical permission registry matching the authorization matrix in `SECURITY_SPEC.md`; unknown or typoed permission strings must fail closed (or fail at compile/startup time via typed enums).
2. **Role-to-Permission Governance & Anti-Escalation:**
   - Allow custom or composite roles only by assigning permissions from the canonical registry.
   - Enforce a **no-escalation rule**: an actor granting or editing a role can never assign permissions that exceed their own effective permissions unless they hold a dedicated `security:manage_roles` super-admin capability.
3. **Resource Scope & Cache Consistency:**
   - Combine permission checks with resource-level ownership/department scope checks on every read, mutation, and list query.
   - When caching resolved user permissions, invalidate or version-bump cached permission sets immediately upon role assignment or revocation (never wait for long JWT expiries to revoke admin privileges).

<!-- checklist -->
- [ ] Authorization checks evaluate typed `resource:action` permissions in a central policy layer aligned with `SECURITY_SPEC.md`
- [ ] Role-management endpoints enforce no-privilege-escalation checks and reject unknown permission identifiers
- [ ] Permission revocations take effect promptly (via short cache TTL or immediate version/cache invalidation) and combine with resource-scope checks
