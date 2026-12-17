---
id: git/release/continuous-deploy
domain: git
group: release
title: Continuous Deployment on Merge
description: Automated deployment triggered on green merges to main with fast verification and instant revert/redeploy rollback
order: 50
disciplines:
  - shared
min_level: L1
max_level: L4
conflicts:
  - git/release/manual-tag
  - git/release/release-train
---

## Release Flow: Continuous Deployment on Merge

Ship small, verified changes continuously whenever Pull Requests pass CI and merge to `main`:

1. **Automated Green-Merge Deployment:**
   - Trigger production build and deployment automatically from CI or the hosting platform (Vercel, Cloudflare Pages, Railway, or GitHub Actions) only after all required checks pass on `main`.
   - Keep every merged commit production-safe; never merge half-wired code that depends on manual follow-up edits before deploying.
2. **Fast Revert Rollback:**
   - When a deployment introduces a regression, prioritize immediate rollback (platform instant rollback to previous immutable deployment or `git revert` on `main`) before diagnosing the root cause.

<!-- checklist -->
- [ ] Production deploys run automatically only after required CI/build checks succeed on `main`
- [ ] Every merged commit is production-ready and rollback via previous deployment or `git revert` is tested and fast
