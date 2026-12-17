---
id: bridges/protocol/rest-code-first
domain: bridge
group: protocol
title: REST JSON (Code-First)
description: Pragmatic REST JSON API where backend handlers/schemas own the contract and lightweight shared types or generated OpenAPI docs stay in sync
order: 30
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/protocol/rest-contract-first
  - bridges/protocol/graphql
  - bridges/protocol/trpc
  - bridges/protocol/grpc-connect
---

<!-- target: frontend -->
## API Protocol: REST JSON Code-First (Frontend)

1. **Boundary Validation Against Backend Drift:**
   - Parse critical API response payloads through typed runtime schemas (Zod) at the API client boundary rather than trusting unsafe `as MyType` type assertions, so backend payload shifts fail predictably during development and tests.
   - Keep endpoint paths, query builders, and DTO types centralized in `src/lib/api/` rather than scattering hardcoded URL strings across UI components.

<!-- checklist -->
- [ ] All REST endpoints and DTO schemas live in a centralized client module rather than scattered UI strings
- [ ] Critical responses are validated with runtime schemas instead of blind `as` type casts

<!-- target: backend -->
## API Protocol: REST JSON Code-First (Backend)

1. **Resource-Oriented HTTP Semantics & Boundary DTOs:**
   - Use standard HTTP methods (`GET` safe/idempotent, `POST` create, `PUT`/`PATCH` update, `DELETE` remove) and accurate status codes (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`).
   - Validate every request body, query param, and path param into explicit Request DTOs and serialize explicit Response DTOs (never return raw database ORM models directly over HTTP).
   - Keep route contracts documented via code-derived OpenAPI annotations or concise endpoint documentation in `BACKEND_SPEC.md`.

<!-- checklist -->
- [ ] Endpoints use proper HTTP methods, accurate status codes, and explicit Request/Response DTOs (never raw DB models)
- [ ] Every endpoint validates path, query, and body inputs strictly at the transport boundary
