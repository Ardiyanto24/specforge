---
id: git/discipline/web
domain: git
group: discipline
discipline_delta: web
title: Web Git Delta
description: Strictly non-redundant Git workflow rules specific to Web projects.
order: 5
disciplines: [web]
min_level: L1
---

## Web Lockfile & Preview Deploy Discipline

Commit lockfiles alongside dependency updates and check preview deploy URLs.

<!-- checklist -->
- Verify no secrets or `.env` files are staged
- Verify frontend build succeeds cleanly on CI
