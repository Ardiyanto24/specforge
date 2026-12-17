---
id: observability/log-retention/centralized-searchable
domain: observability
group: log-retention
title: Centralized Searchable Log Aggregation & Split Retention
description: Off-host centralized log ingestion (Loki, OpenSearch, Better Stack, or Datadog) with split retention policies for application logs versus security audit logs
order: 61
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - observability/log-retention/ephemeral-rotating
---

## Log Storage & Retention: Centralized Searchable & Split Retention

Ship structured JSON logs off-host into a centralized, indexed log store (Grafana Loki, OpenSearch, Better Stack Logs, or Datadog Logs) so multi-instance triage and forensic audits survive container restarts and host failures:

1. **Automated Off-Host Shipping & Indexed Queries:**
   - Deploy a lightweight log shipper (Fluent Bit, Vector, or Alloy) reading container JSON streams with bounded disk buffers and backpressure handling so collector outages never block application writes.
   - Index stable low-cardinality filter fields (`service`, `env`, `level`, `channel`, `request_id`, `trace_id`) to keep search fast and storage costs predictable.
2. **Split Retention Policies (App Logs vs Security Audit Logs):**
   - Separate retention tiers explicitly per `OBSERVABILITY_SPEC.md` and `SECURITY_SPEC.md`:
     - **Application & Access Logs:** hot searchable retention for `14-30 days` (with optional cold compressed archival if needed).
     - **Security Audit Logs (`channel: "security_audit"`):** isolated retention stream kept `180-365+ days` (or regulatory minimum) with restricted read-only access and no manual deletion by application engineers.
3. **Ingestion Budget & Drop Guardrails:**
   - Guard against runaway error loops exhausting log quotas via log-shipper rate limits, debug-log disablement in production, and daily ingestion-volume alerts.

<!-- checklist -->
- [ ] All services ship structured JSON logs off-host to centralized searchable storage indexed by `service`, `env`, `level`, `request_id`, and `trace_id`
- [ ] Application logs (`14-30d` hot) and security audit logs (`180-365+d` restricted) enforce separate retention tiers matching `OBSERVABILITY_SPEC.md`
- [ ] Log shippers apply local buffer bounds and ingestion-volume alerts so log spikes never exhaust disk or billing budgets
