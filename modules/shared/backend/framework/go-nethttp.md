---
id: backend/framework/go-nethttp
domain: backend
group: framework
title: Go + net/http (Standard Library)
description: Thin Go HTTP transport layer built on the Go 1.22+ standard library ServeMux with zero external router lock-in
order: 20
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - lang:go
conflicts:
  - backend/framework/go-gin
  - backend/framework/go-echo
  - backend/framework/go-chi
  - backend/framework/go-fiber
  - backend/framework/node-nestjs
  - backend/framework/node-hono
  - backend/framework/python-fastapi
  - backend/framework/rust-axum
---

## Backend Framework: Go + `net/http` (Standard Library)

Use the Go 1.22+ standard library `http.ServeMux` strictly inside the HTTP transport layer (`internal/platform/http` and handler packages), completely isolated from domain logic:

1. **Server Setup & Method-Aware Routing:**
   - Pin the Go toolchain version in `go.mod` and `Dockerfile`.
   - Use Go 1.22+ pattern routing (`GET /api/orders/{id}`) with `r.PathValue("id")` and explicit `http.Server` timeouts (`ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, `IdleTimeout`).
   - Wrap request bodies with `http.MaxBytesReader` on every mutating route before JSON decoding (`dec.DisallowUnknownFields()`).
2. **Explicit Middleware Chain Order:**
   - Compose standard `func(http.Handler) http.Handler` middleware in deterministic outer-to-inner order: `RequestID` -> `StructuredRequestLogger` (`log/slog`) -> `RecoverPanic` -> `MaxBodyLimit` -> `SecurityHeaders` -> `RateLimit` -> `Auth/RBAC`.
   - Do not enable permissive wildcard CORS when traffic arrives via a same-origin reverse proxy or BFF.
3. **Strict Handler Boundaries & Context Propagation:**
   - Handlers only parse/validate inputs, extract actor claims from `r.Context()`, call service methods, and write JSON responses via a shared response helper.
   - **Red line:** `service` and `repository` packages must never import `net/http` response writers or HTTP-specific request structs.
   - Always pass `r.Context()` into services and repositories so client disconnects and deadlines cancel in-flight database queries.
   - Drain active connections on `SIGTERM`/`SIGINT` via `server.Shutdown(shutdownCtx)`.

<!-- level: L3+ -->
4. **Centralized Error Mapping (`application/problem+json`):**
   - Use a custom handler wrapper `func(http.ResponseWriter, *http.Request) error` that translates domain errors (`ErrNotFound`, `ErrConflict`, `ErrForbidden`, validation errors) into RFC 9457 `application/problem+json` responses with `request_id`.
<!-- /level -->

<!-- checklist -->
- [ ] `service` and `repository` packages stay decoupled from `net/http` transport types and always receive `r.Context()`
- [ ] `http.Server` defines explicit read/write/idle timeouts, `http.MaxBytesReader` guards body sizes, and `server.Shutdown` handles `SIGTERM`/`SIGINT`
- [ ] `go vet ./...` passes cleanly and middleware executes in deterministic outer-to-inner order
<!-- level: L3+ -->
- [ ] Centralized handler error wrapper maps domain errors to `application/problem+json` without leaking internal error strings
<!-- /level -->
