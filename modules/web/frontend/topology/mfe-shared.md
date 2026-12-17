---
id: frontend/topology/mfe-shared
domain: frontend
group: topology
title: Micro-Frontends (Shared Runtime / Module Federation)
description: Runtime-composed micro-frontends sharing a single shell and synchronized core dependencies via Module Federation
order: 43
disciplines:
  - web
min_level: L4
max_level: L4
conflicts:
  - frontend/topology/single-app
  - frontend/topology/multi-app-monorepo
  - frontend/topology/mfe-isolated
---

## Frontend Topology: Micro-Frontends (Shared Runtime / Module Federation)

1. **Strict Singleton & Contract Governance:**
   - Pin shared runtime singletons (`react`, `react-dom`, router, design-system tokens) with explicit semver compatibility rules so two incompatible React instances never mount simultaneously.
   - Define typed remote entry contracts (`@org/mfe-contracts`) versioned via semver; breaking changes require a deprecation window and an ADR in `docs/adr/`.
2. **Fault-Tolerant Remote Loading:**
   - Wrap every remote micro-frontend mount point in an isolated Error Boundary + `<Suspense>` fallback with a strict load timeout so a broken remote entry degrades gracefully instead of crashing the host shell.
3. **Decoupled Cross-MFE Communication & CSS Isolation:**
   - Prohibit remotes from mutating another remote's internal store directly; communicate across MFE boundaries only via typed custom events, URL state, or explicit host-provided callbacks.
   - Scope CSS (prefixed tokens, CSS Modules, or isolated layers) so one remote's stylesheets never corrupt sibling remotes.

<!-- checklist -->
- [ ] Shared runtime singletons (`react`, router, design tokens) enforce strict semver compatibility across host and remotes
- [ ] Every remote mount point is wrapped in an Error Boundary + Suspense fallback with load timeout protection
- [ ] Remotes communicate only via typed boundary contracts/URL state and isolate CSS from sibling remotes
