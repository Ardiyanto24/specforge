---
id: database/backup-dr/scheduled-logical-dump
domain: database
group: backup-dr
title: Scheduled Logical Dump (Encrypted Off-Site)
description: Automated encrypted logical dumps (pg_dump/mysqldump/sqlite .backup) stored off-site with GFS retention policy and scheduled restore verification
order: 150
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/backup-dr/pitr-wal-archiving
  - database/backup-dr/managed-cross-region-dr
---

## Backup & DR Strategy: Scheduled Logical Dump

Maintain reliable, verifiable backups with low operational overhead when an RPO measured in hours (e.g. daily or 6-hourly) satisfies `DATABASE_SPEC.md`:

1. **Consistent Encrypted Dumps & Off-Site Isolation:**
   - Run consistent logical dumps on a fixed schedule (`pg_dump --format=custom --no-owner`, `mysqldump --single-transaction`, `mongodump --oplog`, or `sqlite3 .backup`).
   - Encrypt every dump artifact at rest (age/GPG/KMS server-side encryption) before or during upload to **separate off-site object storage** on a different failure domain/account from the database server, using write-only/append credentials so a compromised DB host cannot delete historical backups.
2. **GFS Retention & Mandatory Restore Testing:**
   - Apply Grandfather-Father-Son (GFS) retention aligned with `DATABASE_SPEC.md` (for example: 7-14 daily, 4 weekly, 3-12 monthly snapshots) with automated expiry lifecycle rules.
   - Verify backup integrity automatically (checksum + non-zero size check + failure webhook alert) and execute a documented **restore test into an isolated staging/test database** on a regular cadence; an untested dump is not a valid backup.

<!-- checklist -->
- [ ] Consistent scheduled logical dumps are encrypted and uploaded to an off-site storage provider separate from the database host with GFS retention
- [ ] Backup credentials prevent a compromised DB host from deleting older archives, and job failures emit immediate alerts
- [ ] Restore procedure is documented and periodically verified against an isolated test database
