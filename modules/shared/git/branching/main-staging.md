---
id: git/branching/main-staging
domain: git
group: branching
title: Main + Staging Promotion Branching
description: Two-stage branch promotion where feature PRs merge to staging for integration/QA verification before clean promotion into production main
order: 21
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - git/branching/trunk-main
---

## Branching Strategy: `main` + `staging` Promotion

```text
main (production-ready, tagged releases)
  ^
  +-- promotion PR from staging (after QA & migration rehearsal)
        ^
staging (integrated staging environment)
  ^
  +-- feat/<slug> | fix/<slug> (short-lived feature PRs)
```

1. **Controlled Staging Verification:**
   - Merge day-to-day feature and bug-fix Pull Requests into **`staging`**, which auto-deploys to the staging environment for end-to-end integration tests, migration rehearsals, and stakeholder UAT.
   - Promote **`staging` -> `main`** strictly via a reviewed promotion Pull Request (using regular merge commits so commit hashes remain aligned between `staging` and `main`, avoiding squash drift between promotion branches).
2. **Emergency Hotfix Backporting:**
   - Apply urgent production hotfixes via `hotfix/<slug>` branched from `main`, merge to `main` after review and CI pass, and immediately merge `main` back into `staging` so fixes are never overwritten on the next release.

<!-- checklist -->
- [ ] Feature PRs merge to `staging` for QA/migration verification before reviewed promotion PRs merge into `main`
- [ ] Promotion merges preserve commit ancestry between `staging` and `main`, and production hotfixes backport immediately to `staging`
