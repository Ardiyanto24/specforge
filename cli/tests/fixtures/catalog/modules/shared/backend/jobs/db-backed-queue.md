---
id: backend/jobs/db-backed-queue
domain: backend
group: jobs
title: DB-Backed Queue
description: Transactional Postgres-backed job queue.
order: 40
disciplines: [shared]
min_level: L3
requires: [db:postgres]
---

## Transactional Job Queue

Enqueue jobs inside the same database transaction as state mutations.

<!-- checklist -->
- Use SKIP LOCKED polling for concurrent job workers
