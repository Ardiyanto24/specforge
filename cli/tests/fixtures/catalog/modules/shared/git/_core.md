---
id: git/_core
domain: git
group: core
title: Git Core Rules
description: Universal Git hygiene and commit discipline across disciplines.
order: 0
disciplines: [shared]
min_level: L1
---

## Universal Commit Discipline

Use Conventional Commits and never commit secrets or `.env` files.

<!-- level: L2+ -->
## Pull Request Hygiene

Keep pull requests focused and passing CI checks before merge.
<!-- /level -->

<!-- checklist -->
- Verify no secrets or `.env` files are staged
- Run tests before committing
<!-- level: L2+ -->
- Confirm CI checks pass before merging
<!-- /level -->
