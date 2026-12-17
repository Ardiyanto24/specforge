---
id: git/release/release-train
domain: git
group: release
title: Scheduled Release Train Governance
description: Predictable calendar-cadence production releases with cutover freeze windows, automated release candidate verification, and formal go/no-go sign-off
order: 52
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - git/release/continuous-deploy
  - git/release/manual-tag
---

## Release Flow: Scheduled Release Train

Coordinate multi-team enterprise deployments on a predictable release calendar with formal verification gates:

1. **Predictable Cadence & Cutover Freeze:**
   - Cut a Release Candidate (`vX.Y.Z-rc.1`) on a fixed schedule (for example weekly or bi-weekly) from verified `main`; features not merged and green before cutover simply ride the next train rather than delaying everyone else.
   - Run full staging regression suites, database migration dry-runs, DAST security checks, and synthetic smoke tests against the Release Candidate before promoting the identical immutable build artifact to production.
2. **Go/No-Go Checklist & Out-of-Band Hotfixes:**
   - Require release-manager / cross-role sign-off confirming zero open `Sev1` blockers, verified rollback plan, and active on-call coverage during the deployment window (avoiding unstaffed late-night/Friday cutovers).
   - Reserve out-of-band patch releases strictly for `Sev1` production incidents or `Critical` security CVEs, cherry-picked cleanly onto the release commit and backported to `main`.

<!-- checklist -->
- [ ] Release Candidates (`-rc.N`) are cut on a fixed schedule and verified through full staging regression, migration rehearsal, and security checks before production promotion
- [ ] Production promotion deploys the exact tested immutable artifact with formal go/no-go sign-off and reserves out-of-band releases strictly for `Sev1`/critical CVE fixes
