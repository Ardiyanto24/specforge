---
id: database/cache/none
domain: database
group: cache
title: No Dedicated Cache Layer
description: Direct database-first architecture relying on proper SQL indexing and HTTP caching without an extra Redis or in-memory cache tier
order: 120
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/cache/redis-valkey-cache
  - database/cache/in-memory-local
---

## Caching Layer: None (Database-First)

Avoid premature caching complexity when well-indexed database queries already meet latency budgets:

1. **Optimize SQL Before Adding Cache Infrastructure:**
   - Solve slow endpoints first by inspecting `EXPLAIN ANALYZE`, adding proper composite/partial indexes, eliminating N+1 queries, and bounding page sizes rather than masking broken SQL behind an ad-hoc cache.
   - Use standard HTTP cache headers (`Cache-Control`, `ETag`) on public read endpoints where stale-while-revalidate CDN caching is sufficient.
2. **Clean Upgrade Seam:**
   - Do not build undocumented global `map`/`dict` caches inside application singletons to work around missing cache infrastructure; if distributed caching, WebSocket pub/sub, or shared rate-limiting becomes necessary, enable `database/cache/redis-valkey-cache` via `specforge reconfigure`.

<!-- checklist -->
- [ ] Slow read endpoints are optimized via SQL indexing and query plans rather than ad-hoc global process-memory caches
- [ ] Public cacheable reads leverage explicit HTTP `Cache-Control` / `ETag` headers where appropriate
