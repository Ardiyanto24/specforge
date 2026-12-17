---
id: git/team/solo
domain: git
group: team
title: Solo / Small Team Git Workflow
description: Lightweight review discipline for solo founders or small engineering teams prioritizing automated CI checks, clean self-review checklists, and fast iteration
order: 30
disciplines:
  - shared
min_level: L1
max_level: L4
conflicts:
  - git/team/multi-role
---

## Team Workflow: Solo / Small Team

Keep velocity high without sacrificing basic safety nets:

1. **Self-Review & Automated Guardrails:**
   - Review your own full diff before committing or merging to catch leftover debug logs, hardcoded secrets, unrelated edits, or missing files.
   - Rely on automated local/CI checks (lint, typecheck, build, tests) as your primary safety net rather than heavy manual approval bureaucracy.

<!-- level: L3+ -->
2. **Lightweight PR History for Production Changes (L3+):**
   - Even when working solo on a commercial app, use Pull Requests for non-trivial features and schema migrations so CI checks run cleanly and every production change carries a traceable PR summary.
<!-- /level -->

<!-- checklist -->
- [ ] Every diff is self-reviewed before commit/merge for stray debug code, secrets, and unintended edits
- [ ] Automated lint, typecheck, and build/test checks pass before changes land on `main`
<!-- level: L3+ -->
- [ ] Non-trivial production features and DB migrations land via Pull Requests with green CI status
<!-- /level -->
