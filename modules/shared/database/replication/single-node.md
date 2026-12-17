---
id: database/replication/single-node
domain: database
group: replication
title: Single-Node Database Topology
description: Standard single primary database instance with strong read-after-write consistency, clean connection pool abstraction, and backup-backed recovery
order: 140
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/replication/primary-replica
  - database/replication/multi-primary
---

## Replication Topology: Single-Node

Run one authoritative primary database instance when strong read-after-write consistency and low operational complexity fit current read/write throughput:

1. **Vertical Scaling & Pool Abstraction First:**
   - Optimize indexes, query plans, caching, and vertical instance sizing before introducing asynchronous replication complexity.
   - Connect exclusively via logical DNS hostname (`DATABASE_URL`) rather than static IP addresses so promoting a standby or migrating to a larger host requires zero application code changes.
2. **Durability & Upgrade Path:**
   - Because there is no hot standby replica, reliability depends strictly on the active `backup-dr` strategy (`scheduled-logical-dump` or `pitr-wal-archiving`) and tested restore drills.
   - When read load or availability SLA outgrows a single node, upgrade cleanly to `database/replication/primary-replica` via `specforge reconfigure`.

<!-- checklist -->
- [ ] Application connects via DNS hostname (never hardcoded IP) with bounded connection pooling and explicit query timeouts
- [ ] Backup and tested restore procedures compensate for single-node availability risk according to `DATABASE_SPEC.md`
