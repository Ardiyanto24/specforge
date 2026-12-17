---
id: security/audit-trail/auth-and-admin-events
domain: security
group: audit-trail
title: Auth & Admin Event Audit Trail
description: Structured logging of authentication lifecycle events and privileged administrative mutations with actor, target, timestamp, and request correlation
order: 70
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/audit-trail/structured-security-audit
  - security/audit-trail/immutable-tamper-evident
---

## Security Audit Trail: Auth & Admin Events

Record essential accountability events for authentication and administrative actions so security incidents can be investigated cleanly:

1. **Mandatory Captured Events:**
   - Log all authentication lifecycle events: successful logins, failed logins (with failure reason category, never the submitted password), logout, password change/reset, MFA enrollment/disable, and API key creation/revocation.
   - Log all privileged administrative mutations: role/permission changes, user suspension/activation, configuration toggles, and manual billing/order overrides.
2. **Consistent Structured Event Fields:**
   - Emit every audit event as structured JSON with `event_type`, `timestamp_utc`, `actor_id`, `actor_role`, `target_type`, `target_id`, `outcome` (`success` | `denied` | `failed`), `ip_address`, `user_agent`, and `request_id`.
   - Separate security audit events cleanly from noisy debug logs (using a dedicated `channel: "security_audit"` marker) so retention and querying remain straightforward.

<!-- checklist -->
- [ ] All login, logout, password/MFA changes, API key mutations, and admin actions emit structured `security_audit` events
- [ ] Audit events include `timestamp_utc`, `actor_id`, `target_type`/`target_id`, `outcome`, `ip_address`, and `request_id` without logging passwords or raw tokens
