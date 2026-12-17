---
id: observability/_core
domain: observability
group: _core
title: Observability Core
description: Core cross-discipline observability standards spanning L3-L4 (request/trace correlation, structured JSON logs, zero secret/PII logging, critical backup/WAL/disk alerts, and non-blocking instrumentation)
order: 10
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Core Observability Standards

Instrument every production service, worker, and scheduled job so failures surface quickly without leaking sensitive data:

1. **Mandatory Correlation IDs (`request_id` / `trace_id`):**
   - Generate or accept a valid `X-Request-Id` at the edge/ingress boundary, propagate it across internal service calls, database query comments, and background job payloads, and echo `X-Request-Id` in every HTTP response header.
   - Include `request_id` (and `trace_id` when tracing is enabled) in every log line and error-tracker event so an incident can be reconstructed end-to-end across layers.
2. **Structured JSON Logging Only:**
   - Emit single-line structured JSON logs to `stdout`/`stderr` using a dedicated logging library (never raw unstructured `console.log`, `print()`, or `fmt.Println` in production paths).
   - Standardize core fields across all services: `timestamp_utc`, `level`, `service`, `env`, `msg`, `request_id`, `duration_ms`, and structured error attributes (`error_code`, `error_type`).
3. **Zero Secrets & Raw PII in Telemetry:**
   - Configure centralized redaction filters on loggers, error trackers, and trace exporters to strip passwords, `Authorization` headers, cookies, session tokens, API keys, webhook signing secrets, and raw sensitive PII (national IDs, card numbers, raw emails/phones where unnecessary) before data leaves the process.
4. **Critical Infrastructure Failure Alerts & Non-Blocking Telemetry:**
   - Configure mandatory **`Critical`** alerts for database backup failures, continuous WAL/binlog archiving stalls, and persistent disk-capacity thresholds (`>= 80%` Warning, `>= 90%` Critical) so silent infrastructure exhaustion never causes data loss.
   - Keep telemetry export strictly non-blocking and bounded in memory: an unreachable metrics/trace collector must degrade gracefully and never crash or stall core user transactions.

<!-- level: L4 -->
## Enterprise SLO & Telemetry Governance (L4)

1. **Formal Telemetry Contracts & Cardinality Budgets:**
   - Enforce label/attribute cardinality limits on metrics and traces (never put unbounded `user_id`, raw UUIDs, or full query strings into metric labels) and review SLO targets and alert policies in `OBSERVABILITY_SPEC.md` whenever critical user journeys change.
<!-- /level -->

<!-- checklist -->
- [ ] Every HTTP request and background job propagates `request_id`/`trace_id` (`X-Request-Id` echoed in responses) across logs and error reports
- [ ] Production services emit structured JSON logs only with automated scrubbing of secrets, auth headers, tokens, and raw sensitive PII
- [ ] `Critical` alerts cover backup failures, WAL archiving stalls, and disk exhaustion (`>= 90%`), and telemetry export is non-blocking
<!-- level: L4 -->
- [ ] Metric/trace label cardinality budgets and formal SLO review rules are enforced per `OBSERVABILITY_SPEC.md`
<!-- /level -->
