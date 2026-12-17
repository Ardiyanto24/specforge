---
id: database/cache/redis-valkey-cache
domain: database
group: cache
title: Redis / Valkey Distributed Cache
description: Shared Redis or Valkey caching layer with versioned namespaced keys, mandatory TTL with jitter, stampede protection, private networking, and fallback behavior
order: 121
disciplines:
  - shared
min_level: L3
max_level: L4
provides:
  - cache:redis
conflicts:
  - database/cache/none
  - database/cache/in-memory-local
---

<!-- target: database -->
## Caching Layer: Redis / Valkey Distributed Cache

Use **Redis** or **Valkey** as a shared caching, distributed rate-limiting, and pub/sub coordination tier:

1. **Key Naming, Mandatory TTLs & Stampede Defense:**
   - Enforce deterministic versioned key prefixes: `{env}:{service}:{domain}:v{n}:{tenant_or_entity_id}` so schema changes invalidate cleanly without scanning the entire keyspace.
   - **Never** write cache entries without an explicit TTL (`EX`/`PX`). Add small random TTL jitter (5-15%) to prevent synchronized expiration storms, and protect expensive misses with single-flight coalescing or short negative caching.
   - Never run `KEYS *` or unbounded `SMEMBERS` in production; use `SCAN` or bounded data structures.
2. **Memory Policy & Graceful Degradation:**
   - Configure dedicated cache instances with `maxmemory` and `allkeys-lru` (or `volatile-lru`), strictly separated from durable queue instances that require `noeviction`.
   - Treat cache reads as best-effort: apply short connection/read timeouts (`50ms`-`200ms`) and fail gracefully to the primary database (with rate protection) if the cache node is momentarily unreachable, while failing closed for security-critical controls where specified in `SECURITY_SPEC.md`.

<!-- checklist -->
- [ ] Every cache key follows a versioned `{env}:{service}:{domain}:v{n}:{id}` namespace with an explicit jittered TTL (zero `KEYS *` calls)
- [ ] Cache instances use bounded `maxmemory` + LRU eviction (separated from `noeviction` queues) and short client timeouts with safe degradation

<!-- target: ops -->
## Redis / Valkey Network Isolation & Security

1. **Private Network & Authentication:**
   - Bind Redis/Valkey strictly to private networking (never expose port `6379` publicly), require ACL/password authentication (`requirepass` / Redis ACLs) and TLS across non-localhost links, and disable dangerous admin commands (`FLUSHALL`, `CONFIG`) for application users.

<!-- checklist -->
- [ ] Redis/Valkey port `6379` is isolated to private networking with authentication and TLS enabled where applicable
- [ ] Destructive administrative commands are restricted via Redis/Valkey ACLs
