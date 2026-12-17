---
id: backend/jobs/redis-queue
domain: backend
group: jobs
title: Redis / Valkey Queue Worker
description: High-throughput Redis or Valkey background job queue (Asynq, BullMQ, Celery+Redis) with outbox safety, retries, and dead-letter queues
order: 52
disciplines:
  - shared
min_level: L3
max_level: L4
requires:
  - cache:redis
conflicts:
  - backend/jobs/none
---

## Background Jobs: Redis / Valkey Queue Worker

Use a dedicated Redis/Valkey job queue (**Asynq** in Go, **BullMQ** in Node.js, **Celery/ARQ** in Python, or **Sidekiq-style** Redis workers) for high-throughput asynchronous processing:

1. **Redis Persistence & Queue Isolation:**
   - Configure the Redis/Valkey instance backing queues with `noeviction` maxmemory policy (never LRU/LFU eviction on queue keys) and AOF/RDB persistence enabled so queued jobs are not silently evicted under memory pressure.
   - Separate queue key prefixes (or dedicated Redis instances) from ephemeral application caches, and isolate slow/heavy queues (exports, media processing) from latency-sensitive queues (OTP/password reset emails).
2. **Idempotency, Outbox & Dead-Letter Queues:**
   - Because Redis enqueueing is outside the SQL transaction, enqueue only **after** DB commit (or via a transactional outbox table for financial/critical flows) and ensure every job handler is strictly **idempotent**.
   - Configure explicit job timeouts, bounded exponential backoff retries, stalled-job recovery, and a Dead-Letter Queue (DLQ) with alerting and manual replay tooling.
   - Keep payloads lightweight (entity IDs, correlation `request_id`), never store raw secrets in job payloads, and drain active workers cleanly on `SIGTERM`.

<!-- checklist -->
- [ ] Queue Redis/Valkey uses `noeviction` memory policy with persistence enabled and separates critical fast queues from heavy slow queues
- [ ] Jobs enqueue safely after DB commit (or via transactional outbox) and all job handlers are idempotent with bounded retries, timeouts, and DLQ monitoring
- [ ] Workers propagate `request_id` in structured logs, omit secrets from job payloads, and drain cleanly on `SIGTERM`
