---
id: observability/_core
domain: observability
group: core
title: Observability Core Standards
description: Baseline structured logging, health endpoints, and error reporting.
order: 0
disciplines: [shared]
min_level: L2
---

## Structured Logging & Health Probes

Emit structured JSON logs with correlation IDs and expose `/healthz` and `/readyz`.

<!-- level: L3+ -->
## Active Error Tracking & SLO Alerts

Capture unhandled exceptions with scrubbed PII and alert on error budget burn.
<!-- /level -->

<!-- checklist -->
- Emit structured JSON logs without secrets or raw PII
<!-- level: L3+ -->
- Verify `/healthz` and `/readyz` probes and error tracking hooks are active
<!-- /level -->
