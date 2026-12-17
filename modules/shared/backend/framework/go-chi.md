---
id: backend/framework/go-chi
domain: backend
group: framework
title: Go + Chi
description: Idiomatic Go HTTP transport layer built on go-chi/chi composable standard-library middleware and route grouping
order: 23
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - lang:go
conflicts:
  - backend/framework/go-nethttp
  - backend/framework/go-gin
  - backend/framework/go-echo
  - backend/framework/go-fiber
  - backend/framework/node-nestjs
  - backend/framework/node-hono
  - backend/framework/python-fastapi
  - backend/framework/rust-axum
---

## Backend Framework: Go + Chi

Use **Chi** (`github.com/go-chi/chi/v5`) strictly as a lightweight, `net/http`-compatible router and middleware composer inside the transport layer:

1. **Router Setup & Explicit Server Timeouts:**
   - Pin Go and `chi/v5` versions in `go.mod` and `Dockerfile`.
   - Mount Chi behind an explicit `http.Server` with `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, and `IdleTimeout`, plus `server.Shutdown(ctx)` on `SIGTERM`/`SIGINT`.
   - Enforce request body limits via `http.MaxBytesReader` (or a bounded body-limit middleware) before JSON decoding.
2. **Composable Middleware Order:**
   - Register root middleware via `r.Use(...)` in strict order: `RequestID` -> `RealIP` (only behind trusted reverse proxy headers) -> `StructuredRequestLogger` (`log/slog`) -> `Recoverer` -> `BodyLimit` -> `SecurityHeaders` -> route-group `RateLimit` and `Auth/RBAC` via `r.Route(...)` / `r.Group(...)`.
   - Note that `chi/middleware.Timeout` cancels context deadlines; verify handlers respect `ctx.Done()` and never write to `http.ResponseWriter` after a timeout fires.
3. **Transport Isolation:**
   - Handlers extract route params (`chi.URLParam(r, "id")`), validate DTOs, read actor context from `r.Context()`, call services, and write responses.
   - **Red line:** `service` and `repository` packages must never import `github.com/go-chi/chi/...` or `net/http` response types.

<!-- level: L3+ -->
4. **Consistent Problem Details Error Mapping:**
   - Route handler errors through a shared HTTP error encoder that outputs RFC 9457 `application/problem+json` with `request_id` and hides raw internal errors.
<!-- /level -->

<!-- checklist -->
- [ ] `service` and `repository` packages never import Chi or `net/http` writers and receive `r.Context()`
- [ ] `http.Server` sets explicit timeouts, body limits guard mutations, and `server.Shutdown` handles `SIGTERM`/`SIGINT`
- [ ] Middleware order is deterministic across `r.Use` and `r.Group` scopes, and `go vet ./...` passes
<!-- level: L3+ -->
- [ ] Shared HTTP error encoder maps domain errors to `application/problem+json` with `request_id`
<!-- /level -->
