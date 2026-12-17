---
id: backend/framework/node-hono
domain: backend
group: framework
title: Node.js / Edge (TypeScript) + Hono
description: Lightweight Web Standards TypeScript HTTP layer built on Hono with Zod schema validation, typed middleware, and runtime-portable handlers
order: 26
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - lang:node
conflicts:
  - backend/framework/go-nethttp
  - backend/framework/go-gin
  - backend/framework/go-echo
  - backend/framework/go-chi
  - backend/framework/go-fiber
  - backend/framework/node-nestjs
  - backend/framework/python-fastapi
  - backend/framework/rust-axum
---

## Backend Framework: Node.js / Edge (TypeScript) + Hono

Use **Hono** with strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) as a fast, Web Standards HTTP transport layer portable across Node.js and edge/serverless runtimes:

1. **Runtime Portability & Server Safety:**
   - Pin runtime versions (`Node >=20` or Workers compatibility date) and standardize on `pnpm`.
   - Validate all route params, query strings, headers, and JSON bodies with `@hono/zod-validator` (or equivalent strict Zod middleware) before invoking services.
   - Apply explicit body size limits (`bodyLimit`) and secure headers (`secureHeaders`) globally. On long-running Node.js servers (`@hono/node-server`), configure explicit server timeouts and close HTTP server + DB pools cleanly on `SIGTERM`/`SIGINT`.
2. **Typed Middleware Order:**
   - Define strongly typed `AppBindings` / `Variables` (`requestId`, `actor`, `logger`) on `new Hono<{ Bindings: ...; Variables: ... }>()` so handlers never use untyped `any` context bags.
   - Register middleware in deterministic order: `requestId` -> structured JSON logger -> `bodyLimit` -> `secureHeaders` -> route-group `rateLimit` -> `auth`/`rbac`.
3. **Strict Domain Isolation:**
   - Route handlers extract validated inputs and `c.get("actor")`, pass plain typed objects (never `Hono.Context`) to services, and serialize explicit response DTOs.
   - Keep business logic and repository code free of `hono` imports so core logic can be unit tested without spinning up an HTTP adapter.

<!-- level: L3+ -->
4. **Centralized `app.onError` (`application/problem+json`):**
   - Configure a single `app.onError` handler that maps domain errors and Zod validation failures to RFC 9457 `application/problem+json` with `request_id`, logging full stack traces internally without leaking them to clients.
<!-- /level -->

<!-- checklist -->
- [ ] Strict TypeScript (`strict: true`), `pnpm`, typed Hono `Variables`, and Zod boundary validation are active on all routes
- [ ] Services and repositories never import `hono` or accept `Hono.Context` directly
- [ ] Global `bodyLimit`, `secureHeaders`, and clean shutdown (on Node servers) are configured
<!-- level: L3+ -->
- [ ] Centralized `app.onError` maps domain and validation errors into `application/problem+json` with `request_id`
<!-- /level -->
