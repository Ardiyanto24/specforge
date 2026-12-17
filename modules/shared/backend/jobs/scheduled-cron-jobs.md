---
id: backend/jobs/scheduled-cron-jobs
domain: backend
group: jobs
title: Scheduled Cron Jobs (Distributed Lock)
description: Periodic background tasks protected by distributed leader locks, idempotent execution windows, and failure alerting to prevent double-runs
order: 54
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - backend/jobs/none
---

## Background Jobs: Scheduled Cron Jobs

Run recurring maintenance, reconciliation, and cleanup schedules safely across deployments and multi-instance scaling:

1. **Mandatory Distributed Lock (Anti-Double-Run):**
   - **Never** run uncoordinated in-process cron loops across multiple backend instances where every replica executes the same billing, digest, or cleanup job simultaneously.
   - Guard every scheduled execution with a distributed lease or leader lock (PostgreSQL advisory lock `pg_try_advisory_lock` / DB lease row with TTL, Redis lock with lease renewal, or single-schedule orchestrator such as Kubernetes CronJob / River PeriodicJob).
2. **Idempotent Time Windows & Overlap Protection:**
   - Design scheduled tasks to scan explicit durable state (e.g., `status = 'pending' AND due_at <= now()`) rather than assuming a tick never fired late or missed a minute during a deploy.
   - Prevent overlapping runs of the same job when one run exceeds its schedule interval, and bound batch sizes (`LIMIT 500`) so cleanup queries never lock production tables.
3. **Observability & Silent-Failure Prevention:**
   - Log structured `job_name`, `run_id`, `duration_ms`, `processed_count`, and `status` on every run, and emit dead-man's-switch heartbeats or failure alerts for business-critical schedules (billing, settlement, backup pruning).

<!-- checklist -->
- [ ] Every scheduled job uses a distributed lock or single-runner orchestrator to prevent duplicate execution across replicas
- [ ] Scheduled queries operate on durable state windows with bounded batch sizes and overlap prevention
- [ ] Critical cron jobs emit structured completion logs and alert on failures or missed heartbeats
