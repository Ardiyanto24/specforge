---
id: frontend/topology/multi-app-monorepo
domain: frontend
group: topology
title: Multi-App Monorepo
description: Multiple independently deployed web apps (e.g. public portal, admin console) sharing internal workspace packages via pnpm workspaces
order: 41
disciplines:
  - web
min_level: L4
max_level: L4
conflicts:
  - frontend/topology/single-app
  - frontend/topology/mfe-isolated
  - frontend/topology/mfe-shared
---

## Frontend Topology: Multi-App Monorepo

1. **Workspace Layout & Strict Dependency Direction:**
   ```text
   apps/
   ├── web/                  # Public customer-facing app
   ├── admin/                # Internal operations / admin console
   packages/
   ├── ui/                   # Shared design system primitives
   ├── api-client/           # Shared typed API contracts & clients
   └── config/               # Shared tsconfig, lint, and styling presets
   ```
   - Apps under `apps/*` may import from `packages/*`, **never** directly from another app (`apps/admin` must never import from `apps/web`).
   - Workspace packages must not import from `apps/*` (zero circular workspace edges).
2. **Pinned Internal Protocol & Build Orchestration:**
   - Reference internal packages via `workspace:*` in `pnpm-workspace.yaml` and orchestrate cached affected-only builds/tests (e.g. Turborepo or pnpm `--filter`) in CI so unrelated apps do not rebuild unnecessarily.
3. **Independent Environment & Auth Isolation:**
   - Each app maintains its own `.env.example`, deployment pipeline, and domain/origin configuration so an outage or secret rotation in one app does not compromise sibling apps.

<!-- checklist -->
- [ ] Workspace enforces unidirectional imports (`apps/* -> packages/*` only; zero cross-app or package-to-app imports)
- [ ] Internal dependencies use `workspace:*` with filtered/cached CI pipelines per affected app
- [ ] Each app keeps isolated environment variables, deployment artifacts, and auth origins
