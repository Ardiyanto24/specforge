---
id: frontend/testing/strict
domain: frontend
group: testing
title: Frontend Testing - Strict
description: Enterprise L4 verification adding automated WCAG accessibility audits, cross-browser/mobile matrices, visual regression, and bundle budgets
order: 82
disciplines:
  - web
min_level: L4
max_level: L4
conflicts:
  - frontend/testing/light
  - frontend/testing/standard
---

## Frontend Testing Discipline: Strict (L4)

1. **Complete Standard Suite Plus Cross-Browser & Mobile Viewport Matrix:**
   - Run Playwright E2E critical journeys across desktop Chromium/Firefox/WebKit and mobile viewport profiles, covering tenant switching, RBAC/ABAC boundary denials, and degraded downstream API responses.
2. **Automated Accessibility & Keyboard Audits:**
   - Run automated WCAG AA assertions (e.g. `@axe-core/playwright`) on every key route and interactive dialog state (open modal, form errors, light/dark themes) and fail CI on serious or critical violations.
3. **Visual Regression, Contract Drift & Performance Budgets:**
   - Verify frontend API client types stay synchronized with backend OpenAPI/GraphQL/Protobuf contracts in CI.
   - Enforce deterministic JS bundle size ceilings and visual regression checks on shared design system primitives so unintended layout regressions are caught before release.

<!-- checklist -->
- [ ] Playwright E2E runs across desktop/mobile viewports covering P0 journeys, authorization boundaries, and degraded API states
- [ ] Automated axe accessibility checks fail CI on serious/critical WCAG violations across key routes and themes
- [ ] CI enforces API contract type parity and bundle-size budgets before merge
