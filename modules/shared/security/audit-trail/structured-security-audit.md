---
id: security/audit-trail/structured-security-audit
domain: security
group: audit-trail
title: Structured Security Audit Trail
description: Dedicated database/centralized security audit records capturing before/after redacted diffs, actor context, reason metadata, and synchronized observability retention
order: 71
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/audit-trail/auth-and-admin-events
  - security/audit-trail/immutable-tamper-evident
---

## Security Audit Trail: Structured Security Audit

Persist complete, queryable security audit records for all sensitive business mutations, permission changes, and data access events:

1. **Transactional Audit Recording with Redacted Diffs:**
   - Persist security audit entries in a dedicated append-focused `security_audit_logs` table (or dedicated audit stream) inside the same transaction as critical state transitions (`role_changed`, `payout_approved`, `data_exported`, `record_deleted`, `webhook_mismatch`).
   - Record structured `before_state` and `after_state` JSON diffs with automated scrubbing of secrets and sensitive PII fields, plus optional `reason` / ticket reference for administrative overrides.
2. **Complete Actor & Impersonation Context:**
   - Capture `actor_id`, `actor_type` (`user` | `admin` | `service_key` | `system`), `impersonator_id` (when support impersonation is active), `tenant_id` (when multi-tenant), `ip_address`, `request_id`, and `trace_id`.
3. **Retention & Observability Synchronization:**
   - Enforce longer retention for security audit trails than ordinary application logs (matching `SECURITY_SPEC.md` and `OBSERVABILITY_GUIDE.md`), restrict audit-table permissions to `INSERT`/`SELECT` for application roles, and alert on suspicious spikes in `denied` (`403`) or privilege-change events.

<!-- checklist -->
- [ ] Sensitive business, auth, and admin mutations persist structured audit records with scrubbed before/after diffs and complete actor/impersonator metadata
- [ ] Application database roles cannot `UPDATE` or `DELETE` historical security audit rows, and retention aligns with `SECURITY_SPEC.md`
- [ ] Security audit events propagate `request_id`/`trace_id` and feed anomaly alerts in `OBSERVABILITY_GUIDE.md`
