---
id: frontend/topology/single-app
domain: frontend
group: topology
title: Single Frontend Application
description: One unified frontend codebase and deployment unit with route groups separating public and authenticated areas
order: 40
disciplines:
  - web
min_level: L1
max_level: L4
conflicts:
  - frontend/topology/multi-app-monorepo
  - frontend/topology/mfe-isolated
  - frontend/topology/mfe-shared
---

## Frontend Topology: Single Application

1. **Unified Codebase & Clear Route Boundaries:**
   - Keep all pages, layouts, and shared UI inside a single frontend application deployed as one artifact.
   - Use route groups or dedicated route prefixes (`/`, `/app/*`, `/admin/*`) with distinct layouts and authorization guards instead of spinning up separate repositories prematurely.
2. **Avoid Cross-Area Bundle Bloat:**
   - Lazy-load heavy admin-only libraries (rich editors, chart engines, CSV/PDF exporters) so public visitors never download privileged dashboard dependencies.
3. **Clean Internal Module Imports:**
   - Organize domain logic cleanly under `src/features/<domain>/` or `src/lib/` with unidirectional imports (`app/routes -> templates -> organisms -> molecules -> atoms`) and zero circular dependencies.

<!-- checklist -->
- [ ] Public and authenticated/admin areas are cleanly separated by route groups and layouts within one deployable app
- [ ] Heavy admin-only dependencies are lazy-loaded and excluded from public landing bundles
- [ ] Internal imports remain unidirectional with zero circular dependencies
