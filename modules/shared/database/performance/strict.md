---
id: database/performance/strict
domain: database
group: performance
title: Query Performance Discipline - Strict (L4)
description: High-scale L4 query engineering enforcing strict p95 latency budgets, covering/partial indexes, non-blocking index creation, bloat tracking, and CI query regressions
order: 111
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - database/performance/standard
---

## Query Performance Discipline: Strict (L4)

Apply rigorous database performance engineering for high-throughput, latency-sensitive, or large-dataset platforms:

1. **Latency Budgets & Automated Query Regression Checks:**
   - Define explicit query latency budgets in `DATABASE_SPEC.md` (e.g. OLTP hot-path p95 `< 20ms`, max buffers read per request) and track `pg_stat_statements` mean/p95/total execution time continuously.
   - Assert bounded query counts per critical endpoint inside integration tests so accidental N+1 regressions fail CI automatically.
2. **Advanced Indexing, Bloat & Lock Safety:**
   - Use **partial indexes** (`WHERE status = 'pending'`) and **covering indexes** (`INCLUDE (...)`) to enable index-only scans on hot paths while keeping index footprints small enough to stay resident in RAM.
   - **Red line:** Never run blocking `CREATE INDEX` on active large production tables; use `CREATE INDEX CONCURRENTLY` (PostgreSQL) or online DDL with strict `lock_timeout` and `statement_timeout`.
   - Monitor table/index bloat, dead-tuple ratios, autovacuum lag, transaction ID wraparound age, and long-running `idle in transaction` sessions with automated alerting.

<!-- checklist -->
- [ ] Critical endpoints enforce automated query-count ceilings (anti-N+1) and track `pg_stat_statements` latency budgets against `DATABASE_SPEC.md`
- [ ] Hot tables use targeted partial/covering indexes created non-blockingly (`CONCURRENTLY`) with explicit `lock_timeout`
- [ ] Autovacuum lag, table/index bloat, transaction wraparound age, and long `idle in transaction` sessions are monitored continuously
