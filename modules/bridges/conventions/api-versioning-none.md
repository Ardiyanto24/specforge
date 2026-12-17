---
id: bridges/conventions/api-versioning-none
domain: bridge
group: conventions
title: API Versioning - Coupled / Unversioned (/api/*)
description: Single coupled frontend-backend API surface without URL version prefixes, relying on additive backward-compatible evolution
order: 62
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/conventions/api-versioning-url
---

<!-- target: frontend -->
## API Versioning Policy: Coupled Unversioned (Frontend)

1. **Additive Evolution & Deploy Tolerance:**
   - Consume clean `/api/<resource>` paths without redundant version prefixes when the frontend and backend deploy together under one team.
   - Ignore unknown optional fields in API responses safely so backend additive rollouts never break live browser tabs running the previous frontend build during a deploy window.

<!-- checklist -->
- [ ] Frontend targets `/api/<resource>` cleanly and tolerates additive optional response fields safely
- [ ] Breaking payload renames coordinate deploy ordering (expand first, switch UI, then contract)

<!-- target: backend -->
## API Versioning Policy: Coupled Unversioned (Backend)

1. **Expand-Then-Contract for Live Tabs:**
   - Even without `/v1/` prefixes, treat in-flight browser tabs as live clients during deployments: add new fields/endpoints first, keep old optional fields supported through one release cycle, and remove deprecated fields only after the updated frontend is live.
   - Do not expose unversioned internal `/api/*` routes to external third-party partners; switch to `api-versioning-url` before publishing public or mobile APIs.

<!-- checklist -->
- [ ] Backend changes follow additive expand-then-contract so live browser tabs do not break mid-deploy
- [ ] Unversioned coupled endpoints remain internal to the co-deployed web app (never promised to external partners)
