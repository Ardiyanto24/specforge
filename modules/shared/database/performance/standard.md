---
id: database/performance/standard
domain: database
group: performance
title: Query Performance Discipline - Standard (L3)
description: Production L3 query hygiene covering EXPLAIN ANALYZE on hot paths, FK/filter indexing, keyset pagination on large tables, and anti-N+1 checks
order: 110
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - database/performance/strict
---

## Query Performance Discipline: Standard (L3)

Keep database latency predictable as tables grow from thousands to millions of rows:

1. **Mandatory Indexing & Query Plan Reviews:**
   - Index every foreign key used in joins or cascading deletes, every frequent `WHERE`/`ORDER BY` composite filter (aligning column order with equality predicates first, then range/sort columns), and avoid redundant overlapping indexes that slow down writes.
   - Inspect `EXPLAIN (ANALYZE, BUFFERS)` on every new hot-path endpoint or multi-table report query before merge to catch unintended sequential scans or disk spills.
2. **Pagination, Batching & Slow-Query Visibility:**
   - Enforce a hard maximum page size (`<= 100`) on every list endpoint; use **keyset/cursor pagination** (indexed `(created_at DESC, id DESC)`) on large or infinitely scrolled datasets instead of high-`OFFSET` scans.
   - Eliminate N+1 queries via joins or batched `IN`/`ANY` lookups, enable slow-query logging (`log_min_duration_statement` e.g. `250ms`-`500ms`) and `pg_stat_statements` monitoring in production.

<!-- checklist -->
- [ ] Foreign keys and hot filter/sort paths are backed by purposeful indexes verified with `EXPLAIN (ANALYZE, BUFFERS)`
- [ ] List queries cap maximum page size, use keyset pagination on large datasets, eliminate N+1 loops, and log slow queries in production
