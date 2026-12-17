---
id: backend/testing/light
domain: backend
group: testing
title: Backend Testing - Light (L2)
description: Pragmatic L2 backend verification focusing on critical business logic unit tests and core happy/error HTTP flow smoke tests
order: 70
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - backend/testing/standard
  - backend/testing/strict
---

## Backend Testing Discipline: Light

Verify core correctness quickly during early MVP iteration without heavy test infrastructure overhead:

1. **Focused Unit Tests for Critical Logic:**
   - Write unit tests for pure business rules, money/pricing calculations, input validation edge cases, and permission checks.
   - Avoid brittle tests that merely assert mock call counts on trivial pass-through CRUD getters.
2. **Core API Smoke Verification:**
   - Cover primary end-to-end API flows (auth login/me, primary resource create/read, validation 400 error, unauthorized 401/403 error) against a lightweight local test server or SQLite/test DB.
   - Run static checks (typecheck, linter, `go vet` / `ruff` / `tsc --noEmit`) plus unit tests automatically before every commit and in CI.

<!-- checklist -->
- [ ] Critical business logic, money calculations, and boundary validation rules have focused unit tests
- [ ] Core API flows (auth, primary CRUD, 400/401/403 responses) pass automated smoke tests alongside static lint/type checks
