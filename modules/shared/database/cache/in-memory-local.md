---
id: database/cache/in-memory-local
domain: database
group: cache
title: Bounded In-Memory Process Cache
description: Single-node process-local LRU cache with strict entry/byte ceilings, short TTLs, and explicit ban on storing user sessions or multi-instance shared state
order: 122
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/cache/none
  - database/cache/redis-valkey-cache
  - backend/topology/serverless-functions
  - ops/topology/multi-instance-load-balanced
---

## Caching Layer: Bounded In-Memory Local Cache

Use a process-local cache strictly on single-node long-running backends for small, mostly-static read data (feature configs, reference lookup tables, JWKS public keys):

1. **Strict Bounds & Eviction (Zero Unbounded Maps):**
   - **Red line:** Never build an unbounded `map` or plain object cache that grows until the process crashes with Out-Of-Memory (OOM). Use a bounded LRU/tinyLFU cache enforcing both maximum entry/byte capacity and explicit short TTLs.
   - Ensure thread/concurrency safety (mutex/sharded map in Go, `moka`/`DashMap` in Rust, single-event-loop Map/LRU in Node) and cache immutable values so callers cannot accidentally mutate shared cached objects.
2. **Single-Node Boundary:**
   - Never store user login sessions, distributed rate-limit counters, or financial balances in process-local memory. If the deployment scales horizontally (`multi-instance-load-balanced`) or moves to serverless, migrate to `database/cache/redis-valkey-cache`.

<!-- checklist -->
- [ ] Process-local cache enforces strict max capacity (LRU eviction), explicit short TTLs, and immutable cached values (zero unbounded maps)
- [ ] In-memory cache stores only replaceable read lookups (never sessions, financial state, or multi-instance coordination data)
