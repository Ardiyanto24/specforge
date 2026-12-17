---
id: backend/framework/rust-axum
domain: backend
group: framework
title: Rust + Axum
description: Type-safe async Rust HTTP transport layer built on Axum, Tokio, and Tower middleware with compile-time extractor safety and graceful shutdown
order: 28
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - lang:rust
conflicts:
  - backend/framework/go-nethttp
  - backend/framework/go-gin
  - backend/framework/go-echo
  - backend/framework/go-chi
  - backend/framework/go-fiber
  - backend/framework/node-nestjs
  - backend/framework/node-hono
  - backend/framework/python-fastapi
---

## Backend Framework: Rust + Axum

Use **Axum** (`axum` + `tokio` + `tower-http`) strictly as the HTTP transport adapter while enforcing compile-time safety, non-blocking async execution, and clean domain separation:

1. **Toolchain, State & Graceful Shutdown:**
   - Pin the Rust toolchain in `rust-toolchain.toml` and commit `Cargo.lock` for binary services.
   - Inject shared dependencies via `axum::extract::State<AppState>` using cheap `Arc`-wrapped pools/clients; never use global mutable state.
   - Wire `axum::serve(listener, app).with_graceful_shutdown(shutdown_signal())` to trap `SIGTERM` and `SIGINT`, stop accepting connections, drain active requests, and close DB pools cleanly.
   - **Never** use `.unwrap()` or `.expect()` on untrusted request data or runtime I/O paths; propagate typed errors via `?` and `thiserror`.
   - Offload CPU-intensive operations (e.g. Argon2id password hashing, PDF rendering) onto `tokio::task::spawn_blocking` so Tokio worker threads never stall.
2. **Tower Layer & Middleware Order:**
   - Remember Tower layers wrap bottom-to-top; compose `ServiceBuilder` in outer-to-inner execution order: `SetRequestIdLayer` -> `TraceLayer` (`tracing` JSON) -> `CatchPanicLayer` -> `TimeoutLayer` -> `RequestBodyLimitLayer` -> security headers -> route-group `RateLimit` and `Auth/RBAC` extractors.
3. **Strict Domain Isolation:**
   - Handlers validate extractors (`Path`, `Query`, `Json` + `validator`/`garde`), extract authenticated principals, call domain services, and return `Result<impl IntoResponse, AppError>`.
   - **Red line:** Domain services and repositories must never depend on `axum::http` response builders or extractor types.

<!-- level: L3+ -->
4. **Typed `IntoResponse` Error Mapping (`application/problem+json`):**
   - Implement `IntoResponse` once on a transport `ApiError` wrapper converting domain errors into RFC 9457 `application/problem+json` payloads with `request_id` while emitting internal error causes solely via `tracing::error!`.
   - Enforce `cargo clippy --all-targets -- -D warnings` and `cargo fmt --check` in CI.
<!-- /level -->

<!-- checklist -->
- [ ] `AppState` is injected via `State<AppState>`, request paths forbid `.unwrap()`/`.expect()`, CPU work uses `spawn_blocking`, and `with_graceful_shutdown` handles `SIGTERM`/`SIGINT`
- [ ] `ServiceBuilder` enforces request ID, `tracing` JSON logs, panic catch, timeout, and body size limits in explicit outer-to-inner order
- [ ] Domain services and repositories stay decoupled from `axum` transport types
<!-- level: L3+ -->
- [ ] `ApiError::into_response` maps domain errors to `application/problem+json` with `request_id`, and `cargo clippy -- -D warnings` passes
<!-- /level -->
