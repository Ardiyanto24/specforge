---
id: observability/telemetry/full-otel-distributed
domain: observability
group: telemetry
title: Full OpenTelemetry (Logs, Metrics & Distributed Traces)
description: Vendor-neutral OpenTelemetry Collector pipeline uniting W3C distributed traces, RED/USE metrics, and trace-correlated structured logs with tail-based sampling
order: 22
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - observability/telemetry/logs-and-error-tracking
  - observability/telemetry/metrics-and-dashboards
---

## Telemetry Stack: Full OpenTelemetry & Distributed Tracing

Standardize on vendor-neutral **OpenTelemetry (OTel)** across frontend, API gateways, backend services, databases, and async workers for end-to-end distributed visibility:

1. **Unified OTel SDK & Collector Pipeline:**
   - Instrument services via standard OTel SDKs exporting over OTLP (gRPC/HTTP) to a local or sidecar **OpenTelemetry Collector**, avoiding vendor lock-in inside application code.
   - Propagate W3C Trace Context (`traceparent`, `tracestate`, and safe `baggage`) across HTTP requests, gRPC calls, message-broker headers, and scheduled jobs.
2. **Trace-Correlated Logs, Metrics & Exemplars:**
   - Inject `trace_id` and `span_id` automatically into every structured JSON log line and link high-latency metric histogram buckets to trace exemplars so engineers jump from a `p99` spike straight to the offending trace in one click.
   - Create explicit child spans around slow boundaries (SQL queries with parameterized statements only, Redis calls, outbound third-party HTTP APIs, webhook handlers, and queue consumers).
3. **Cost-Controlled Sampling & Privacy Processors:**
   - Apply head/tail sampling in the OTel Collector: retain **100% of error traces and slow traces exceeding the `p99` latency threshold** while probabilistically sampling healthy baseline traffic (e.g. `5%-10%`) to control storage cost.
   - Enforce collector-level PII/secret redaction processors as defense-in-depth alongside application-level scrubbing.

<!-- checklist -->
- [ ] All services export OTLP traces, metrics, and trace-correlated logs (`trace_id`/`span_id`) via an OpenTelemetry Collector using W3C Trace Context
- [ ] Database queries (parameterized), caches, outbound HTTP calls, and async workers emit explicit child spans
- [ ] OTel Collector enforces tail/head sampling (100% errors + slow traces, sampled baseline) and collector-level PII/secret scrubbing
