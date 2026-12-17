---
id: database/replication/primary-replica
domain: database
group: replication
title: Primary-Replica (Read/Write Split & Failover)
description: Primary-Standby replication with explicit write_pool vs read_pool routing, Read-Your-Own-Writes protection, replication lag monitoring, and controlled failover
order: 141
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - database/replication/single-node
  - database/replication/multi-primary
  - database/engine/sqlite-local
  - database/engine/turso-libsql
---

<!-- target: database -->
## Replication Topology: Primary-Replica (Master-Standby)

Scale read-heavy workloads and strengthen high availability with streaming primary-to-replica replication:

1. **Replication Hygiene & Replica Safety:**
   - Configure streaming replication with replication slots (plus `max_slot_wal_keep_size` bounds so an offline replica can never fill the primary's WAL disk).
   - Enable `hot_standby_feedback = on` (or explicit `max_standby_streaming_delay`) for analytics/reporting replicas to prevent read queries from being canceled abruptly during vacuum replay while bounding primary bloat.
   - Verify standby promotion and fencing procedures (Patroni, managed Multi-AZ failover, or documented runbook) so an old primary can never accept split-brain writes after failover.

<!-- checklist -->
- [ ] Streaming replication bounds WAL retention (`max_slot_wal_keep_size`) and prevents split-brain writes during failover promotion
- [ ] Failover promotion and replica rebuild procedures are documented and exercised on staging

<!-- target: backend -->
## Read/Write Pool Routing & Read-Your-Own-Writes (Backend)

1. **Explicit `write_pool` vs `read_pool` Separation:**
   - Maintain two explicit pools in the backend runtime: `write_pool` (pointing strictly to the Primary) and `read_pool` (pointing to read replica(s) with automatic fallback to `write_pool` if replicas are degraded).
   - Route **only** explicitly lag-tolerant read queries (catalog listings, public feeds, analytics dashboards, heavy exports) to `read_pool`.
2. **Mandatory Read-Your-Own-Writes Protection:**
   - **Red line:** Never route authentication checks, authorization/permission lookups, payment/balance reads, checkout state reads, or immediate post-mutation refetches to an asynchronous replica.
   - For user-facing flows that immediately redirect or refetch after a write, either pin that query to `write_pool`, enforce a short post-write sticky-primary window (e.g. session/cookie watermark `primary_until`), or compare LSN/commit watermarks before reading from a replica.

<!-- checklist -->
- [ ] Backend separates `write_pool` (primary) and `read_pool` (replicas) and routes only explicitly lag-tolerant queries to `read_pool`
- [ ] Auth, RBAC, financial reads, and immediate post-write reads enforce Read-Your-Own-Writes via `write_pool` pinning or LSN/sticky-primary watermarks

<!-- target: observability -->
## Replication Lag & Failover Alerting (Observability)

1. **Lag Thresholds & Replica Health Signals:**
   - Continuously monitor `pg_stat_replication` / replica replay lag (both byte lag and seconds lag) alongside replica reachability.
   - Alert at `Warning` when lag exceeds acceptable read staleness (e.g. `> 5s`) and `Critical` when lag breaches SLA or replication disconnects, documenting automatic read-pool fallback thresholds in `OBSERVABILITY_SPEC.md`.

<!-- checklist -->
- [ ] Replication replay lag (time and bytes) and replica connectivity are graphed with Warning and Critical alerts
- [ ] Alert runbook documents lag thresholds for draining or bypassing a stale read replica
