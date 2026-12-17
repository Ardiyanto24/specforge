---
id: observability/log-retention/ephemeral-rotating
domain: observability
group: log-retention
title: Ephemeral Host-Rotating Logs
description: Bounded local Docker/host JSON log rotation (max-size and max-file) with disk-space safeguards suitable for lean single-host or PaaS-buffered workloads
order: 60
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - observability/log-retention/centralized-searchable
---

## Log Storage & Retention: Ephemeral Rotating Logs

Keep host-local container and process logs strictly bounded so log growth can never fill the server disk and crash the application or database:

1. **Bounded Rotation Policy:**
   - Configure explicit log rotation on Docker (`json-file` driver with `max-size: "20m"`, `max-file: "5"` or `local` driver) and system services (`logrotate` with compression), capping total disk space per service.
   - Keep security audit events persisted durably in the database or off-host archive rather than relying on ephemeral container stdout buffers.
2. **Operational Triage Hygiene:**
   - Ensure operators can query recent logs rapidly with `jq` or structured container CLI filters by `request_id` and `level`, and rely on the active error tracker for longer-term exception history (30-90 days).

<!-- checklist -->
- [ ] Every container and host daemon enforces bounded log rotation (`max-size` and `max-file`) preventing unbounded disk consumption
- [ ] Durable security audit events and long-term exception histories are stored outside ephemeral container stdout buffers
