---
id: database/backup-dr/managed-cross-region-dr
domain: database
group: backup-dr
title: Managed Automated Snapshots & Cross-Region DR
description: Cloud-managed PITR snapshots replicated cross-region with deletion protection, independent logical backup export, and documented RPO/RTO failover drills
order: 152
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - database/backup-dr/scheduled-logical-dump
  - database/backup-dr/pitr-wal-archiving
---

<!-- target: database -->
## Backup & DR Strategy: Managed Cross-Region DR

Leverage managed database provider PITR and cross-region snapshot replication while still verifying independent recoverability:

1. **Provider PITR, Cross-Region Replication & Deletion Protection:**
   - Enable managed automated daily snapshots plus continuous Point-in-Time Recovery retention covering at least the compliance window in `DATABASE_SPEC.md` (typically 7-35 days).
   - Enable automated **cross-region snapshot copying** (or cross-region read replica) encrypted with region-appropriate KMS keys so a full cloud-region outage does not cause catastrophic data loss.
   - Enforce instance-level **deletion protection** and require final snapshot creation on termination.
2. **Verified RPO/RTO & Provider-Lockout Safety:**
   - Run scheduled restore drills by spinning up a cloned instance from a cross-region snapshot, running schema/data sanity checks, measuring actual RTO, and tearing down the test instance cleanly.

<!-- checklist -->
- [ ] Managed DB enforces continuous PITR, cross-region encrypted snapshot replication, and instance deletion protection
- [ ] Periodic cross-region restore drills verify actual RPO and RTO against `DATABASE_SPEC.md`

<!-- target: ops -->
## Cross-Region DR Runbook & Independent Export (Ops)

1. **Failover Automation & Independent Escape Backup:**
   - Maintain a versioned DR runbook covering DNS/connection-string cutover, KMS key availability in the secondary region, and secret/config parity for standby application deployments.
   - For high-compliance or business-critical platforms, schedule a periodic independent encrypted logical export to a separate cloud account/bucket to protect against account-level compromise or billing lockout.

<!-- checklist -->
- [ ] Cross-region DR runbook documents secondary-region KMS keys, connection cutover, and standby app readiness
- [ ] Independent off-account backup or break-glass isolation guards against single-account compromise
