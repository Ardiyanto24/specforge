---
id: observability/signals/app-health-latency
domain: observability
group: signals
title: Application Health & Latency Signals
description: Golden-signal monitoring for HTTP 5xx rates, p95/p99 endpoint latency, database pool saturation, cache hit rate, and background job queue lag
order: 30
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Monitored Signals: Application Health & Latency

Track the core reliability signals that detect service degradation before customers experience full downtime:

1. **HTTP Availability & Latency Distributions:**
   - Monitor overall and per-critical-route `5xx` error rates, request throughput drops, and `p50`/`p95`/`p99` latency histograms against the Warning and Critical thresholds documented in `OBSERVABILITY_SPEC.md`.
   - Separate client errors (`4xx`) from server faults (`5xx`) while still tracking unexpected spikes in `400`/`422` after new frontend deploys.
2. **Database, Cache & Worker Saturation:**
   - Track database connection pool utilization (`active / max`), connection wait duration, slow query counts, replication lag (when replicas exist), and Redis memory/eviction/hit ratios.
   - Track background queue depth, oldest pending job age (queue lag), retry rates, and Dead-Letter Queue (DLQ) growth so stalled workers trigger immediate alerts.

<!-- checklist -->
- [ ] Dashboards and alerts track HTTP `5xx` rate and `p95`/`p99` latency per critical route against `OBSERVABILITY_SPEC.md` thresholds
- [ ] Database pool saturation, slow queries, cache health, and background job queue lag / DLQ counts are actively monitored
