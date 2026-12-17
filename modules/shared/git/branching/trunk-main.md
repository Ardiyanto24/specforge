---
id: git/branching/trunk-main
domain: git
group: branching
title: Trunk-Based Development (main + Short-Lived Branches)
description: Single persistent main branch kept always green and deployable with short-lived feature branches merged cleanly via squash or fast-forward
order: 20
disciplines:
  - shared
min_level: L1
max_level: L4
conflicts:
  - git/branching/main-staging
---

## Branching Strategy: Trunk-Based (`main`)

```text
main (always green and deployable)
  ^
  +-- feat/<short-slug> | fix/<short-slug> | chore/<short-slug> (short-lived)
```

1. **Single Persistent Branch Rule:**
   - Keep **`main`** as the only long-lived branch; never introduce permanent `develop` or long-running `release/*` branches that accumulate merge debt.
   - Create short-lived task branches (`feat/<scope>-<slug>`, `fix/<scope>-<slug>`, `chore/<slug>`) off the latest `main`, keep Pull Requests small and focused (target `< 400` changed lines of hand-written code), and delete branches immediately after merge.

<!-- level: L3+ -->
2. **Feature Flags for Unfinished Work (L3+):**
   - Merge incomplete multi-step features behind explicit runtime configuration flags rather than holding long-lived branches open for weeks, ensuring `main` remains deployable at any moment.
<!-- /level -->

<!-- checklist -->
- [ ] `main` is the sole persistent branch and remains green and deployable after every merge
- [ ] Work happens on short-lived task branches merged cleanly and deleted immediately after merge
<!-- level: L3+ -->
- [ ] Incomplete multi-day features are gated behind feature flags rather than long-lived branches
<!-- /level -->
