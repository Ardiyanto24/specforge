---
id: frontend/components/shared-design-system
domain: frontend
group: components
title: Shared Design System Package
description: Versioned multi-app internal design system package enforcing tokenized components, visual documentation, and strict breaking-change governance
order: 62
disciplines:
  - web
min_level: L4
max_level: L4
conflicts:
  - frontend/components/headless-owned
  - frontend/components/enterprise-ui-kit
---

## Component Layer: Shared Design System Package

1. **Isolated Internal Package (`packages/ui`):**
   - Publish all foundational tokens, typography, layout primitives, and accessible widgets from a dedicated workspace package (`packages/ui`) with explicit `exports` in `package.json` and zero imports from any product app (`apps/*`).
   - Keep domain-specific business logic (checkout rules, tenant permissions, API calls) strictly outside `packages/ui`; components accept data and callbacks via typed props only.
2. **Public API Stability & Deprecation Policy:**
   - Treat component prop signatures and CSS token names as public contracts. Breaking prop removals require a deprecation cycle, migration notes, and an ADR in `docs/adr/` when tokens or architecture shift across apps.
3. **Accessibility & Visual Regression Verification:**
   - Every shared component must ship with unit/accessibility tests (keyboard navigation, ARIA roles, contrast tokens) and documented usage states (`default`, `hover`, `focus`, `disabled`, `loading`, `error`) before consumption by apps.

<!-- checklist -->
- [ ] Shared UI lives in an isolated package (`packages/ui`) with explicit exports and zero business-logic or app-level imports
- [ ] Breaking prop or token changes follow a documented deprecation path and ADR review
- [ ] Shared primitives verify keyboard accessibility, ARIA semantics, and interactive states in automated tests
