---
id: database/backup-dr/pitr-wal-archiving
domain: database
group: backup-dr
title: Continuous PITR & WAL Archiving
description: Point-in-Time Recovery combining scheduled base backups with continuous WAL/binlog/Litestream archiving, Critical WAL failure alerts, and periodic restore drills
order: 151
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - database/backup-dr/scheduled-logical-dump
  - database/backup-dr/managed-cross-region-dr
---

<!-- target: database -->
## Backup & DR Strategy: Continuous PITR & WAL Archiving

Protect transactional and financial production databases against accidental data loss, bad migrations, or corruption with minute-level Point-in-Time Recovery (PITR):

1. **Base Backups + Continuous WAL / Log Archiving:**
   - Pair periodic full/differential physical base backups with continuous write-ahead log archiving (**pgBackRest** or **WAL-G** for PostgreSQL, **Litestream** for SQLite, or continuous binlog archiving for MySQL).
   - Verify `archive_mode = on` and explicit `archive_timeout` (e.g. `60s`-`300s`) so low-traffic periods still flush WAL segments within the target RPO recorded in `DATABASE_SPEC.md`.
   - Maintain a clear recovery target runbook demonstrating point-in-time recovery to a specific timestamp (`recovery_target_time`) into an isolated recovery instance without overwriting the damaged primary first.

<!-- checklist -->
- [ ] Base backups and continuous WAL/binlog archiving (`pgBackRest`/`WAL-G`/`Litestream`) meet the RPO defined in `DATABASE_SPEC.md`
- [ ] Scheduled PITR restore drills recover to an isolated test instance and verify data integrity and actual RTO

<!-- target: observability -->
## WAL Archiving Failure & Backup Health Alerts (Observability)

1. **Mandatory `Critical` Alerting on Archiving Gaps:**
   - Monitor WAL archive failure counts (`pg_stat_archiver.failed_count`), time since last successful WAL archive (`last_archived_time`), and time since last verified base backup.
   - Fire an immediate **`Critical`** alert whenever continuous WAL archiving fails consecutively, last archive age exceeds the RPO window, or the WAL disk approaches capacity (`>= 80%` Warning, `>= 90%` Critical) so broken archiving never silently disables PITR or halts the database.

<!-- checklist -->
- [ ] `pg_stat_archiver` (or WAL archiver) failures, stale archive age, and missed base backups trigger `Critical` alerts
- [ ] Alert runbook documents immediate remediation steps for WAL archiving stalls and WAL volume growth

<!-- target: ops -->
## Encrypted Off-Site WAL Storage & Access Isolation (Ops)

1. **Off-Site Immutable Bucket & Scoped Archiver Credentials:**
   - Store base backups and continuous WAL segments in encrypted object storage located in an independent provider/account or separate region from the primary database host.
   - Scope the database host's storage credentials to **append/upload + read** only (denying permanent bucket deletion / enabling object versioning or retention lock) so ransomware or operator error on the DB host cannot wipe PITR history.
   - Automate scheduled retention pruning and keep PITR restore scripts versioned under `ops/scripts/`.

<!-- checklist -->
- [ ] WAL archives and base backups are encrypted in off-site object storage isolated from the primary DB host with deletion protection
- [ ] Versioned PITR restore scripts live in `ops/scripts/` and archive credentials cannot permanently purge historical backups
