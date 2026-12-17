---
id: backend/framework/go-fiber
domain: backend
group: framework
title: Go + Fiber
description: High-throughput Go HTTP transport layer built on Fiber with strict fasthttp buffer safety, custom ErrorHandler, and domain isolation
order: 24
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
  - backend/framework/go-chi
  - backend/framework/node-nestjs
  - backend/framework/node-hono
  - backend/framework/python-fastapi
  - backend/framework/rust-axum
---

## Backend Framework: Go + Fiber

Use **Fiber** (`github.com/gofiber/fiber/v2` or `v3`) strictly inside the HTTP transport layer while guarding against `fasthttp` zero-allocation buffer reuse pitfalls:

1. **Fiber Config, Proxy Trust & Buffer Safety:**
   - Pin Go and Fiber versions in `go.mod` and `Dockerfile`.
   - Configure `fiber.Config` explicitly: `BodyLimit`, `ReadTimeout`, `WriteTimeout`, `IdleTimeout`, `EnableTrustedProxyCheck: true` with explicit `TrustedProxies`, and a custom `ErrorHandler`.
   - **Critical `fasthttp` rule:** Never retain slices or strings returned by `c.Params`, `c.Query`, `c.Get`, or `c.Body()` past the request lifecycle (or into background goroutines) unless copied with `utils.CopyString` / `append([]byte(nil), ...)` or `Immutable: true` is enabled.
   - Handle `SIGTERM`/`SIGINT` via `app.ShutdownWithTimeout(...)` before closing DB pools and workers.
2. **Global Middleware Order:**
   - Register middleware in order: `RequestID` -> `StructuredRequestLogger` (`log/slog`) -> `Recover` -> `Helmet`/SecurityHeaders -> `RateLimit` -> `Auth/RBAC` per route group.
3. **Strict Domain Isolation:**
   - Handlers parse and validate DTOs, copy any values passed asynchronously, pass `c.UserContext()` (never `*fiber.Ctx`) to services/repositories, and serialize HTTP responses.
   - **Red line:** `service` and `repository` packages must never import `github.com/gofiber/fiber/...`.

<!-- level: L3+ -->
4. **Custom `ErrorHandler` (`application/problem+json`):**
   - Implement `fiber.Config.ErrorHandler` to translate domain and validation errors into RFC 9457 `application/problem+json` responses with `request_id`, logging unexpected 5xx causes internally only.
<!-- /level -->

<!-- checklist -->
- [ ] `fiber.Config` sets `BodyLimit`, read/write/idle timeouts, `EnableTrustedProxyCheck`, and graceful `ShutdownWithTimeout`
- [ ] `service` and `repository` packages never import Fiber, receive `c.UserContext()`, and never retain reused `fasthttp` buffers across goroutines
- [ ] Middleware executes in deterministic order and `go vet ./...` passes cleanly
<!-- level: L3+ -->
- [ ] Custom Fiber `ErrorHandler` emits RFC 9457 `application/problem+json` without leaking internal error strings
<!-- /level -->
