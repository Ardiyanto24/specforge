---
id: frontend/topology/mfe-isolated
domain: frontend
group: topology
title: Micro-Frontends (Isolated / Multi-Zone)
description: Independently built and deployed web zones stitched at the routing or reverse-proxy layer with zero runtime JS bundle coupling
order: 42
disciplines:
  - web
min_level: L4
max_level: L4
conflicts:
  - frontend/topology/single-app
  - frontend/topology/multi-app-monorepo
  - frontend/topology/mfe-shared
---

## Frontend Topology: Micro-Frontends (Isolated / Multi-Zone)

1. **Path-Based Isolation & Zero Runtime Coupling:**
   - Compose independent frontend zones via reverse proxy, edge router, or framework Multi-Zones (`/shop/*`, `/billing/*`, `/docs/*`), allowing each team to upgrade frameworks and deploy independently.
   - Each zone serves its own static assets under a distinct `assetPrefix` / `basePath` so asset hashes and chunk filenames never collide across zones.
2. **Shared Auth Session & Navigation Contract:**
   - Share authentication state through secure same-origin `HttpOnly` cookies (or SSO token exchange) rather than fragile `localStorage` cross-app hacks.
   - Distribute shared navigation chrome and design tokens via versioned packages (never copy-pasted HTML) and use full document links (`<a>`) when crossing zone boundaries.
3. **Independent Failure Blast Radius:**
   - A deployment bug or runtime crash inside one zone must never take down sibling zones; enforce independent healthchecks and rollback pipelines per zone.

<!-- checklist -->
- [ ] Each micro-frontend zone defines an isolated `basePath` / `assetPrefix` with zero asset path collisions
- [ ] Cross-zone navigation uses full links and shares auth via secure same-origin cookies or SSO (never ad-hoc shared runtime globals)
- [ ] Every zone has independent build, healthcheck, and rollback pipelines
