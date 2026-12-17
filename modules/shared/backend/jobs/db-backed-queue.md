---
id: backend/jobs/db-backed-queue
domain: backend
group: jobs
title: PostgreSQL-Backed Durable Queue
description: Transactional PostgreSQL job queue (River, pg-boss, Graphile Worker, or SKIP LOCKED) guaranteeing atomic enqueue with business mutations
order: 51
disciplines:
  - shared
min_level: L3
max_level: L4
requires:
  - db:postgres
conflicts:
  - backend/jobs/none
  - backend/topology/serverless-functions
  - database/engine/sqlite-local
  - database/engine/turso-libsql
---

## Background Jobs: PostgreSQL-Backed Durable Queue

Use a PostgreSQL-native durable queue (**River** in Go, **pg-boss** or **Graphile Worker** in Node.js, **Procrastinate** in Python, or **`SELECT ... FOR UPDATE SKIP LOCKED`**) so job enqueueing shares ACID atomicity with database writes:

1. **Transactional Enqueue & Idempotent Workers:**
   - Enqueue jobs inside the **same database transaction** as the triggering business mutation (`tx`) so a rolled-back write never leaves an orphaned job and a committed write never drops a job.
   - Design every job handler to be **idempotent** (safe to run more than once) using an explicit uniqueness key or state guard, because workers provide at-least-once delivery.
   - Keep job payloads small (pass entity IDs and metadata, never large blobs or raw secrets/PII).
2. **Retry Policy, Timeouts & Dead-Letter Handling:**
   - Configure bounded exponential backoff retries with jitter, explicit per-job execution timeouts, and a capped worker concurrency limit so a job surge never starves HTTP database connections.
   - Route jobs that exhaust max retries into a dead-letter/failed state with alert notifications and a safe replay workflow.
   - Drain active jobs cleanly on `SIGTERM`/`SIGINT` before exiting the worker process, and prune completed historical jobs periodically to avoid PostgreSQL table bloat.

<!-- checklist -->
- [ ] Jobs are enqueued inside the same PostgreSQL transaction as their triggering business mutation
- [ ] Every job handler is idempotent with explicit timeouts, bounded exponential backoff, concurrency caps, and dead-letter visibility
- [ ] Job payloads omit raw secrets/large blobs, workers drain gracefully on `SIGTERM`, and completed jobs are pruned to prevent table bloat
