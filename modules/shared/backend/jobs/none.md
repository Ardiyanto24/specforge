---
id: backend/jobs/none
domain: backend
group: jobs
title: Synchronous Only (No Background Job Queue)
description: Request-response backend without persistent worker queues, enforcing strict HTTP timeouts and forbidding unmonitored fire-and-forget goroutines/promises
order: 50
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - backend/jobs/db-backed-queue
  - backend/jobs/redis-queue
  - backend/jobs/message-broker
  - backend/jobs/scheduled-cron-jobs
---

## Background Jobs: Synchronous Only (None)

When no durable job queue is enabled, keep all critical work predictable inside bounded request-response lifecycles:

1. **No Unmanaged Fire-and-Forget Side Effects:**
   - **Never** spawn detached `go func()`, unawaited `Promise`, or `BackgroundTasks` for critical writes, payment state updates, or must-deliver notifications that silently vanish if the process crashes or restarts during deploy.
   - Keep request latency bounded with explicit downstream timeouts; if an operation regularly takes more than a few seconds or requires reliable retries, upgrade to `db-backed-queue` or `redis-queue` via `specforge reconfigure`.
2. **Idempotent Retry by Callers:**
   - Ensure critical endpoints handle client retries cleanly so network drops during synchronous calls do not leave partial state.

<!-- checklist -->
- [ ] No critical side effects or state mutations run inside detached fire-and-forget goroutines, unawaited promises, or ephemeral background tasks
- [ ] Synchronous external calls enforce explicit timeouts well below the HTTP server write timeout
