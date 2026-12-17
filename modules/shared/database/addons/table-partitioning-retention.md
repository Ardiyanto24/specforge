---
id: database/addons/table-partitioning-retention
domain: database
group: addons
title: Table Partitioning & Automated Retention
description: Declarative range partitioning for high-growth event, audit, and telemetry tables with partition-key queries, automated pre-creation, and fast DROP/DETACH archival
order: 135
disciplines:
  - shared
min_level: L4
max_level: L4
requires:
  - db:sql
---

## Database Add-on: Table Partitioning & Retention

Apply declarative time-range (or tenant-hash) partitioning to high-volume append-heavy tables (`audit_logs`, `webhook_events`, `analytics_events`, `notifications`) before single tables grow into tens of millions of rows and degrade vacuum/index efficiency:

1. **Partition Key Design & Pruning Discipline:**
   - Partition time-series/event tables using **`PARTITION BY RANGE (created_at)`** (monthly or daily partitions sized to keep active partition indexes comfortably in RAM).
   - Remember PostgreSQL requires the partition key (`created_at`) to be included in every `PRIMARY KEY` and `UNIQUE` constraint on a partitioned table.
   - Require every query against a partitioned table to include a `created_at` range predicate so the planner performs **partition pruning** instead of scanning every historical partition.
2. **Automated Pre-Creation & Fast Retention Archival:**
   - Automate future partition pre-creation (via `pg_partman` or a locked scheduled maintenance job creating partitions at least 2-3 periods ahead, plus a monitored `DEFAULT` partition fallback that triggers an alert if rows ever land in it).
   - Drop expired partitions via `ALTER TABLE ... DETACH PARTITION ... CONCURRENTLY` -> archive to cold encrypted object storage (Parquet/dump) if required -> `DROP TABLE` instead of running massive `DELETE FROM ... WHERE created_at < ...` scans that trigger severe WAL and vacuum bloat.

<!-- checklist -->
- [ ] High-volume append tables use declarative range partitioning with the partition key included in primary/unique keys and hot query predicates
- [ ] Future partitions are pre-created automatically ahead of time with alerting if any rows land in a `DEFAULT` partition
- [ ] Data retention archives and drops expired partitions via `DETACH PARTITION CONCURRENTLY` + `DROP TABLE` rather than massive row-by-row `DELETE` scans
