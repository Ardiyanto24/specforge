---
id: backend/topology/serverless-functions
domain: backend
group: topology
title: Serverless Functions
description: Stateless event-driven or HTTP functions deployed on managed FaaS/edge runtimes with fast cold starts and externalized state
order: 33
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - infra:serverless
conflicts:
  - backend/topology/monolith-layered
  - backend/topology/modular-monolith
  - backend/topology/microservices
  - ops/topology/single-node-colocated
  - database/cache/in-memory-local
  - backend/jobs/db-backed-queue
---

## Backend Topology: Serverless Functions

Design every HTTP or event handler as a short-lived, stateless execution unit suited to managed serverless or edge runtimes (Cloudflare Workers, Vercel Functions, AWS Lambda, Cloud Run):

1. **Strict Statelessness & Cold-Start Hygiene:**
   - **Never** rely on in-process memory, local filesystem writes, or in-process cron loops to persist user sessions, rate-limit counters, uploaded files, or durable background queues across invocations.
   - Keep function bundles lean (avoid heavyweight startup initializers or full-repo imports) and hoist reusable HTTP/DB clients outside the per-request handler so warm invocations reuse connections safely.
2. **Connection & Timeout Discipline:**
   - Use HTTP-based database drivers, serverless connection proxies, or an external connection pooler (e.g. PgBouncer/Supavisor/Hyperdrive) so concurrent function bursts never exhaust database connection limits.
   - Keep synchronous handlers well below the platform execution timeout; offload slow work (PDFs, bulk emails, video/image transforms) to managed queues or scheduled triggers.

<!-- level: L3+ -->
3. **Idempotency & Retried Invocations (L3+):**
   - Treat every serverless trigger (webhook, queue message, scheduled event) as at-least-once delivery: enforce idempotency keys and bounded execution timeouts before mutating state.
<!-- /level -->

<!-- checklist -->
- [ ] Handlers keep zero durable state in process memory or local disk and externalize sessions, files, and caches
- [ ] Database access uses HTTP/serverless drivers or external connection pooling to prevent connection exhaustion under burst concurrency
- [ ] Function handlers complete well within platform timeout budgets and offload long-running tasks externally
<!-- level: L3+ -->
- [ ] Triggered serverless mutations enforce idempotency keys to stay safe under at-least-once retries
<!-- /level -->
