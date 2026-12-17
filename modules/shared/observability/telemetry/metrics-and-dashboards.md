---
id: observability/telemetry/metrics-and-dashboards
domain: observability
group: telemetry
title: Logs, Error Tracking, Metrics & Dashboards
description: Full production metrics instrumentation (RED/USE histograms via Prometheus/Grafana, VictoriaMetrics, or Datadog) paired with structured logs and error tracking
order: 21
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - observability/telemetry/logs-and-error-tracking
  - observability/telemetry/full-otel-distributed
---

## Telemetry Stack: Logs, Error Tracking, Metrics & Dashboards

Combine structured JSON logs and active error tracking with time-series metrics and operational dashboards (Prometheus/VictoriaMetrics + Grafana, or managed Datadog/Grafana Cloud):

1. **RED & USE Metric Instrumentation:**
   - Instrument every HTTP server and worker with **RED** metrics: **Rate** (requests/jobs per second), **Errors** (`5xx` / failed job count), and **Duration** (latency histograms computing `p50`, `p95`, `p99` per normalized route/job).
   - Collect **USE** infrastructure metrics across hosts, databases, and caches: **Utilization**, **Saturation** (DB connection pool wait/active ratio, queue depth, CPU load, memory pressure, disk usage), and **Errors**.
2. **Low-Cardinality Labels & Protected Scrape Endpoints:**
   - Keep metric labels strictly bounded (`service`, `env`, `method`, `route_template`, `status_class`, `job_type`); never attach raw `user_id`, email, or dynamic URL IDs to metric labels.
   - Bind `/metrics` scrape endpoints strictly to private internal networks or authenticated push/collector channels, never exposing raw Prometheus metrics to the public internet.
3. **Versioned Operational Dashboards:**
   - Maintain versioned dashboard definitions (e.g. Grafana JSON in `ops/dashboards/`) covering API Overview, Database & Cache Health, Queue Backlog, and Security/Abuse trends aligned with `OBSERVABILITY_SPEC.md`.

<!-- checklist -->
- [ ] Services expose bounded-cardinality RED metrics (rate, errors, latency histograms) and infrastructure USE metrics (CPU, memory, disk, DB pool, queue depth)
- [ ] Metrics endpoints are restricted to private networks or authenticated collectors and paired with structured logs and active error tracking
- [ ] Core operational dashboards matching `OBSERVABILITY_SPEC.md` are versioned in the repository and display live `p95`/`p99` and error trends
