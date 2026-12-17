---
id: bridges/protocol/rest-contract-first
domain: bridge
group: protocol
title: REST JSON (Contract-First OpenAPI)
description: OpenAPI 3.1 specification acts as the single source of truth generating typed frontend clients and backend server stubs/validators in CI
order: 31
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - bridges/protocol/rest-code-first
  - bridges/protocol/graphql
  - bridges/protocol/trpc
  - bridges/protocol/grpc-connect
---

<!-- target: frontend -->
## API Protocol: REST Contract-First OpenAPI (Frontend)

1. **Generated Typed Client from OpenAPI Spec:**
   - Generate TypeScript DTO types and typed fetch clients directly from the canonical `openapi.yaml` (e.g. `openapi-typescript` / `openapi-fetch` / `orval`) into a clearly marked generated folder (`src/lib/api/generated/`).
   - **Never** hand-edit generated client files or hand-declare duplicate request/response interfaces that drift from `openapi.yaml`.
2. **Contract Drift Gate:**
   - Regenerate client types whenever `openapi.yaml` changes and verify `tsc --noEmit` catches every breaking or renamed field immediately before merge.

<!-- checklist -->
- [ ] Frontend consumes generated OpenAPI types/clients with zero manual edits to generated artifacts
- [ ] API contract changes update `openapi.yaml` first and pass full frontend TypeScript verification

<!-- target: backend -->
## API Protocol: REST Contract-First OpenAPI (Backend)

1. **OpenAPI Spec as Authoritative Contract:**
   - Update `openapi.yaml` (OpenAPI 3.1) **before** implementing or changing any route, parameter, status code, or error envelope (`application/problem+json`).
   - Generate server interfaces/DTOs (e.g. `oapi-codegen`, `kin-openapi`, `openapi-pydantic`, or schema validation middleware) or run contract tests against `openapi.yaml` in CI so implementation cannot drift from the spec.
2. **Backward Compatibility & Spec Linting:**
   - Lint `openapi.yaml` in CI (e.g. Spectral / Redocly) and block unannounced breaking removals/renames of live response fields or required parameters.

<!-- checklist -->
- [ ] `openapi.yaml` is updated before handler code and validated/linted in CI
- [ ] Backend handlers conform strictly to generated OpenAPI DTOs/validators and reject undocumented payload drift
