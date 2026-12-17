---
id: frontend/testing/light
domain: frontend
group: testing
title: Frontend Testing - Light
description: Pragmatic L2 MVP testing covering TypeScript/lint checks, unit tests on critical UI logic, and happy-path smoke verification
order: 80
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - frontend/testing/standard
  - frontend/testing/strict
---

## Frontend Testing Discipline: Light (L2)

1. **Static Safety Gate:**
   - Every change must pass TypeScript typecheck (`tsc --noEmit`), linter, and a clean production build (`pnpm build`) before merging.
2. **Focused Unit Tests on Critical Client Logic:**
   - Write fast Vitest unit tests for non-trivial client logic: Zod form validation schemas, price/date formatting helpers, state reducers, and API error-code mappers.
   - Do not waste effort writing brittle snapshot tests on static presentational markup.
3. **Primary Flow Smoke Verification:**
   - Verify primary user journeys (sign-in, main form submission, loading/empty/error states, mobile viewport layout) via component smoke tests or documented interactive verification before release.

<!-- checklist -->
- [ ] Typecheck, lint, and production build pass cleanly on every change
- [ ] Critical client logic (Zod schemas, formatters, error mappers, stateful helpers) has focused Vitest unit tests
- [ ] Primary user flows and empty/error states are verified without relying on brittle markup snapshots
