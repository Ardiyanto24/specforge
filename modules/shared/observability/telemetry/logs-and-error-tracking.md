---
id: observability/telemetry/logs-and-error-tracking
domain: observability
group: telemetry
title: Structured Logs & Active Error Tracking
description: Lean production telemetry combining structured JSON logs with active exception grouping and release tracking (Sentry, GlitchTip, or Bugsink)
order: 20
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - observability/telemetry/metrics-and-dashboards
  - observability/telemetry/full-otel-distributed
---

## Telemetry Stack: Structured Logs & Error Tracking

Run a lean, high-signal observability stack pairing structured JSON application logs with an active error tracker (such as Sentry, GlitchTip, or Bugsink):

1. **Active Exception Tracking with Release & Context:**
   - Capture unhandled exceptions, `5xx` API failures, and failed background jobs automatically with `release`, `environment`, `service`, `request_id`, and non-PII user/tenant surrogate IDs.
   - Ignore expected client validation errors (`400`/`404`/`422`) in the error tracker so issue queues stay focused on real bugs and outages rather than noise.
2. **Actionable Structured Request & Job Logs:**
   - Log one canonical summary event per completed HTTP request and background job (`method`, `route_template`, `status`, `latency_ms`, `job_name`, `attempt`, `outcome`) so operators can filter slow or failing paths directly from logs.
   - Use explicit log levels consistently (`error` for actionable failures, `warn` for degraded/retried conditions, `info` for lifecycle and request summaries, `debug` disabled in production by default).

<!-- checklist -->
- [ ] Active error tracking captures unhandled exceptions, `5xx` responses, and failed jobs tagged with `release`, `environment`, and `request_id` while excluding noisy `4xx` validation errors
- [ ] Services emit one canonical structured summary log per HTTP request and background job with consistent log-level discipline
