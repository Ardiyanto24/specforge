---
id: backend/testing/standard
domain: backend
group: testing
title: Backend Testing - Standard (L3)
description: Production L3 backend test pyramid combining unit tests, real database integration tests, API contract tests, and regression tests for every bug fix
order: 71
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - backend/testing/light
  - backend/testing/strict
---

## Backend Testing Discipline: Standard

Enforce a balanced production testing strategy that catches real SQL, authorization, and API contract regressions before merge:

1. **Real Database Integration Tests (No Mocked SQL):**
   - Test repository queries, database migrations, unique/FK constraints, and multi-step transactions against a real ephemeral database matching the production engine (e.g. Docker PostgreSQL in CI with per-test transaction rollback or clean schema truncation).
   - **Never** substitute SQLite in-memory tests when production runs PostgreSQL-specific types, constraints, JSONB, or locking semantics.
2. **API Contract & Authorization Boundary Tests:**
   - Exercise full HTTP handler chains (middleware + validation + auth/RBAC + `application/problem+json` error formatting) for every critical endpoint, explicitly asserting `401` (unauthenticated), `403` (wrong role or IDOR cross-user access), `400`/`422` (invalid payload), and `409` (conflict/idempotency).
   - Validate OpenAPI/GraphQL/tRPC schemas in CI so undocumented breaking contract changes fail the build.
3. **Regression & Determinism Discipline:**
   - Every production bug fix must ship with a targeted regression test proving the bug fails before the fix and passes after.
   - Inject clocks and external HTTP clients (`httptest`/MSW/WireMock) so tests never call live third-party networks and remain deterministic under parallel execution.

<!-- checklist -->
- [ ] Repository queries, migrations, and transactions are tested against a real database matching the production engine
- [ ] Critical endpoints have automated API tests covering `401`, `403` (including IDOR ownership checks), `400`/`422`, `409`, and contract schema compliance
- [ ] Tests are deterministic with zero live external network calls, and every bug fix includes a targeted regression test
