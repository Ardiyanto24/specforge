---
id: database/replication/multi-primary
domain: database
group: replication
title: Multi-Primary (Active-Active Distributed Writes)
description: Enterprise L4 active-active multi-primary database topology mandating distributed UUID v7 keys, deterministic conflict resolution or region affinity, and split-brain defense
order: 142
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - database/replication/single-node
  - database/replication/primary-replica
  - database/engine/sqlite-local
  - database/engine/turso-libsql
---

## Replication Topology: Multi-Primary (Active-Active L4)

Adopt active-active multi-primary writes **only** when multi-region write latency or active-active resilience requirements are explicitly justified in `docs/adr/` and `DATABASE_SPEC.md`:

1. **Mandatory Distributed IDs (Zero Auto-Increment Collisions):**
   - **Red line:** Never rely on local sequential `SERIAL`/`IDENTITY` integers for entities writable across multiple primary nodes (causes immediate primary-key collisions).
   - Mandate globally unique **UUID v7** (or ULID / region-prefixed Snowflake IDs) generated deterministically without central sequence coordination.
2. **Region Affinity & Deterministic Conflict Resolution:**
   - Partition write ownership by **home region / tenant shard** (pinning each tenant's writes to one authoritative home primary) wherever possible so concurrent conflicting updates to the same row are structurally avoided.
   - For genuinely multi-master mutable tables, define explicit per-table conflict resolution policies in `DATABASE_SPEC.md` (CRDTs, append-only event/ledger modeling, or Hybrid Logical Clock LWW with conflict audit logging) and **never** perform non-idempotent read-modify-write balance decrements across asynchronous primaries without consensus/quorum.
3. **Split-Brain & Network Partition Protection:**
   - Enforce consensus quorum (Raft/Paxos-backed distributed SQL like CockroachDB/Spanner/YugabyteDB, or witness quorum + automated fencing for multi-master clusters) so partitioned minority nodes refuse writes rather than diverging silently.
   - Monitor inter-region replication lag, conflict error counters, and clock skew (NTP/chrony bounds) continuously with `Critical` escalation.

<!-- checklist -->
- [ ] All active-active writable entities use UUID v7 or collision-free distributed IDs (zero uncoordinated auto-increment primary keys)
- [ ] Write affinity (tenant home region) or explicit deterministic conflict-resolution rules (CRDT / append-only / quorum consensus) are documented in `DATABASE_SPEC.md` and `docs/adr/`
- [ ] Quorum fencing prevents minority split-brain writes, and inter-region lag, clock skew, and conflict counters trigger Critical alerts
