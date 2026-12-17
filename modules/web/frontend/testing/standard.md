---
id: frontend/testing/standard
domain: frontend
group: testing
title: Frontend Testing - Standard
description: Production L3 testing combining unit tests, user-centric component tests (RTL + MSW), and Playwright E2E coverage on critical journeys
order: 81
disciplines:
  - web
min_level: L3
max_level: L4
conflicts:
  - frontend/testing/light
  - frontend/testing/strict
---

## Frontend Testing Discipline: Standard (L3)

1. **Behavior-Driven Component Tests (Testing Library + MSW):**
   - Test critical interactive organisms and forms with Vitest + React Testing Library using accessible queries (`getByRole`, `getByLabelText`) rather than brittle CSS classes or internal implementation details.
   - Mock network responses at the HTTP boundary (e.g. MSW) to verify `loading`, `empty`, `error` (`application/problem+json`), and validation-failure UI flows deterministically.
2. **End-to-End Critical Journey Tests (Playwright):**
   - Maintain automated Playwright E2E tests for P0 business journeys (authentication, core CRUD/checkout flow, role-protected route redirects, URL `searchParams` persistence) running in CI.
   - Assert zero uncaught console errors and zero broken network requests during E2E runs.
3. **Regression Test Rule:**
   - Every production UI bug fix must include a focused regression test proving the failure mode stays fixed.

<!-- checklist -->
- [ ] Interactive components and forms are tested via accessible Testing Library queries with MSW network boundary mocks covering loading/empty/error states
- [ ] Playwright E2E tests verify P0 user journeys in CI with zero uncaught console errors
- [ ] Production UI bug fixes ship with a targeted regression test
