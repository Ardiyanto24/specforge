---
id: security/authorization/abac-tenant-isolated
domain: security
group: authorization
title: Tenant-Isolated ABAC Authorization
description: Attribute-Based Access Control enforcing mandatory tenant_id boundary isolation, resource attributes, and server-verified membership claims across multi-tenant systems
order: 32
disciplines:
  - shared
min_level: L4
max_level: L4
provides:
  - tenant:isolation
conflicts:
  - security/authorization/rbac-basic
  - security/authorization/rbac-granular
---

## Authorization Model: Tenant-Isolated ABAC

Enforce Attribute-Based Access Control (ABAC) with a non-negotiable tenant boundary across every API handler, service method, background worker, and data query:

1. **Mandatory Tenant Boundary Invariant:**
   - Every policy evaluation receives an immutable `PolicyContext` containing verified `actor.user_id`, `actor.tenant_id`, `actor.memberships`, `action`, `resource.tenant_id`, and relevant resource attributes (`status`, `department_id`, `classification`, `owner_id`).
   - Hard-deny (`403` or `404` to avoid cross-tenant existence leakage) whenever `resource.tenant_id !== actor.tenant_id`, evaluated **before** any other attribute rule.
   - Derive `actor.tenant_id` strictly from server-verified session/SSO membership or scoped API key metadata; never accept an unverified `tenant_id` from request payloads or query parameters.
2. **Declarative Policy Engine & Contextual Attributes:**
   - Centralize ABAC rules inside a testable policy decision layer (typed policy functions, OPA/Rego, or Cedar) so authorization logic is audited in one place rather than duplicated across controllers.
   - Support contextual constraints such as record lifecycle state (e.g. only `draft` invoices can be edited), time-boxed support impersonation claims, and sensitivity tiers.
3. **Cross-Tenant Isolation Verification:**
   - Pair ABAC enforcement with database-level isolation (`rls` or `multi-role`) when active, and require automated negative tests proving a user in Tenant A cannot read, mutate, list, export, or trigger jobs on any resource belonging to Tenant B.

<!-- checklist -->
- [ ] Central ABAC policy evaluator verifies `resource.tenant_id === actor.tenant_id` from server-trusted auth context before checking role or resource attributes
- [ ] Cross-tenant resource lookups never leak existence metadata and all policy rules live in one testable policy module
- [ ] Automated CI negative tests verify zero cross-tenant read, write, list, export, or background-job leakage between two tenants
