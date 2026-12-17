---
id: backend/framework/go-echo
domain: backend
group: framework
title: Go + Echo
description: Thin Go HTTP transport layer using Echo with structured middleware order, custom problem+json error handler, and domain isolation
order: 22
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - lang:go
conflicts:
  - backend/framework/go-nethttp
  - backend/framework/go-gin
  - backend/framework/go-chi
  - backend/framework/go-fiber
  - backend/framework/node-nestjs
  - backend/framework/node-hono
  - backend/framework/python-fastapi
  - backend/framework/rust-axum
---

## Backend Framework: Go + Echo

Keep **Echo** strictly confined to the HTTP transport layer (`internal/platform/http` and handler packages), fully isolated from business logic:

1. **Server Configuration & Proxy Trust:**
   - Pin the Go toolchain version in `go.mod` and `Dockerfile`.
   - Initialize `echo.New()` with `e.HideBanner = true`, `e.HidePort = true`, an explicit `e.IPExtractor` trusting only known reverse proxy or BFF subnets, and an explicit `http.Server` configuring `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, and `IdleTimeout`.
   - Handle `SIGTERM` and `SIGINT` by calling `e.Shutdown(shutdownCtx)` before closing DB pools and workers.
2. **Global Middleware Order:**
   - Register middleware in deterministic order: `RequestID` -> `StructuredRequestLogger` (`log/slog`) -> `Recover` -> `BodyLimit` -> `SecureHeaders` -> `RateLimit` (on sensitive routes) -> `Auth/RBAC` (per route group).
   - Disable static file middleware on pure API servers and omit CORS middleware when traffic arrives through a same-origin reverse proxy or BFF.
3. **Strict Handler Boundaries:**
   - Handlers only bind/validate parameters and request bodies, extract actor claims from `c.Request().Context()`, invoke services, and return serialized HTTP responses.
   - **Red line:** `service` and `repository` packages must never import `github.com/labstack/echo/...`.
   - Always pass `c.Request().Context()` downstream so client cancellations and deadlines propagate to database queries and outbound calls.

<!-- level: L3+ -->
4. **Custom `HTTPErrorHandler` (`application/problem+json`):**
   - Override `e.HTTPErrorHandler` to map sentinel/typed domain errors into RFC 9457 `application/problem+json` payloads containing `type`, `title`, `status`, `detail`, and `request_id`, while logging unexpected 5xx causes server-side only.
<!-- /level -->

<!-- checklist -->
- [ ] `service` and `repository` packages never import Echo and always receive `c.Request().Context()`
- [ ] `IPExtractor`, `BodyLimit`, explicit `http.Server` timeouts, and `e.Shutdown` graceful shutdown are configured
- [ ] Middleware executes in deterministic order and `go vet ./...` passes cleanly
<!-- level: L3+ -->
- [ ] Custom `e.HTTPErrorHandler` maps domain errors to `application/problem+json` without leaking internal details
<!-- /level -->
