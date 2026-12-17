---
id: backend/framework/go-gin
domain: backend
group: framework
title: Go + Gin
description: Thin Go HTTP transport layer using Gin with explicit middleware registration, strict DTO validation, and domain isolation
order: 21
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - lang:go
conflicts:
  - backend/framework/go-nethttp
  - backend/framework/go-echo
  - backend/framework/go-chi
  - backend/framework/go-fiber
  - backend/framework/node-nestjs
  - backend/framework/node-hono
  - backend/framework/python-fastapi
  - backend/framework/rust-axum
---

## Backend Framework: Go + Gin

Restrict **Gin** strictly to the HTTP transport layer (`internal/platform/http` and handler packages) so domain code stays testable and framework-independent:

1. **Explicit Engine Initialization & Timeouts:**
   - Pin the Go version in `go.mod` and `Dockerfile`, and set `gin.SetMode(gin.ReleaseMode)` outside local development.
   - Initialize `gin.New()` instead of `gin.Default()` so logging and panic recovery are explicitly wired to `log/slog` structured JSON output rather than Gin's default stdout formatter.
   - Configure `router.SetTrustedProxies(...)` explicitly (never trust all proxies blindly) and run Gin behind an explicit `http.Server` with `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, `IdleTimeout`, and `server.Shutdown(ctx)` on `SIGTERM`/`SIGINT`.
2. **Strict Middleware Order:**
   - Register middleware in order: `RequestID` -> `StructuredRequestLogger` -> `CustomRecovery` -> `BodyLimit` (`http.MaxBytesReader`) -> `SecurityHeaders` -> `RateLimit` -> `Auth/RBAC` per route group.
   - Always call `c.Abort()` whenever a middleware terminates a request early so downstream handlers never execute.
3. **Handler Boundaries & Context Rules:**
   - Handlers bind and validate request DTOs (`c.ShouldBindJSON`, `c.ShouldBindUri`, `c.ShouldBindQuery`), read actor identity from `c.Request.Context()`, call services, and serialize responses.
   - **Red line:** `service` and `repository` packages must never import `github.com/gin-gonic/gin`. Pass `c.Request.Context()` (never `*gin.Context`) into lower layers.

<!-- level: L3+ -->
4. **Structured Error Mapping (`application/problem+json`):**
   - Centralize domain-to-HTTP error translation in a shared responder or error-handling middleware that emits RFC 9457 `application/problem+json` responses with `request_id` and sanitized validation field errors.
<!-- /level -->

<!-- checklist -->
- [ ] `gin.New()` is used with explicit `SetTrustedProxies`, `http.Server` timeouts, body size limits, and graceful `SIGTERM`/`SIGINT` shutdown
- [ ] `service` and `repository` packages never import Gin and receive `c.Request.Context()` instead of `*gin.Context`
- [ ] Auth and validation middleware call `c.Abort()` on failure and `go vet ./...` passes cleanly
<!-- level: L3+ -->
- [ ] Centralized error responder maps domain errors to `application/problem+json` without leaking internal errors
<!-- /level -->
