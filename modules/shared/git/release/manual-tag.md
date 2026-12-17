---
id: git/release/manual-tag
domain: git
group: release
title: Manual Tag-Driven Production Release
description: Controlled production releases triggered explicitly by pushing an annotated SemVer Git tag after staging verification and release-note review
order: 51
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - git/release/continuous-deploy
  - git/release/release-train
---

## Release Flow: Manual Tag-Driven Release

Decouple day-to-day merges from production rollout by triggering production builds exclusively on explicit SemVer Git tags:

1. **Tag-Triggered CI Pipeline:**
   - Merging to `main` (or `staging`) builds and deploys to non-production environments automatically, while production deploys run **only** when an authorized engineer creates and pushes an annotated SemVer tag (`git tag -a v1.2.0 -m "Release v1.2.0"`).
   - Always update `CHANGELOG.md` and confirm staging health and migration rehearsals before cutting a production tag.
2. **Immutable Artifact Promotion & Rollback:**
   - Build versioned artifacts tagged with the exact Git tag (`{registry}/{service}:v1.2.0`) and publish matching GitHub Release notes automatically.
   - Roll back by redeploying the previous known-good release tag cleanly without modifying Git history.

<!-- checklist -->
- [ ] Production deployments trigger strictly on explicit SemVer Git tags after `CHANGELOG.md` and staging checks pass
- [ ] Release artifacts are tagged immutably with the Git tag version and rollback redeploys the prior known-good tag cleanly
