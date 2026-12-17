---
id: backend/_core
domain: backend
group: _core
title: Backend Core
description: Core backend runtime standards spanning L2-L4 (fail-fast config, boundary validation, anti-float money, password hashing, graceful shutdown, structured logging, health endpoints, and Docker hygiene)
order: 10
disciplines:
  - shared
min_level: L2
max_level: L4
---

## Core Backend Engineering Standards

Every backend service must follow these foundational reliability, data integrity, and security standards:

1. **Centralized Fail-Fast Configuration:**
   - Load and validate all environment variables inside one dedicated configuration module at startup.
   - Fail fast on boot with a clear error naming the missing or invalid variable (never print secret values in startup errors or logs).
   - Register every new environment variable in `.env.example` with a safe placeholder value and a short comment explaining its purpose.
2. **Boundary Validation & Safe Error Responses:**
   - Validate all external inputs (path parameters, query parameters, headers, JSON bodies) at the HTTP boundary using a strict schema validator before invoking business logic.
   - **Never** leak raw SQL errors, internal table/column names, stack traces, or dependency internals in HTTP responses. Log full diagnostic context server-side and return a safe client message.
3. **Financial Precision & Credential Hygiene:**
   - **Anti-float for money:** Store and compute monetary values using exact minor-unit integers (`int64`, e.g. cents or whole IDR) or fixed-precision decimals (`Decimal`). Never use binary floating-point types (`float32`/`float64`/`number` decimals) for financial arithmetic.
   - Hash user passwords with **Argon2id** (preferred) or **bcrypt** (cost >= 12), and compare API keys, webhook signatures, or reset tokens using constant-time equality checks.
4. **Explicit Timeouts, Body Limits & Graceful Shutdown:**
   - Configure explicit HTTP server timeouts (read header, read, write, idle) and strict request body size limits to prevent Slowloris attacks and unbounded memory growth.
   - Handle `SIGTERM` and `SIGINT` cleanly: stop accepting new connections, drain in-flight requests within a bounded deadline, then close database pools, caches, and background workers.
   - **Never** run schema migrations automatically during HTTP server boot; execute migrations as an explicit pre-deploy step so concurrent instances never race on DDL locks.

<!-- level: L3+ -->
## Production Runtime, Container & Observability Standards (L3+)

1. **Multi-Stage Non-Root Packaging:**
   - Build services with multi-stage `Dockerfile` definitions targeting minimal pinned runtime images (such as `distroless`, `alpine`, or slim base images) and run the process as a dedicated non-root user.
   - Expose `/healthz` (process liveness without external DB calls) and `/readyz` (readiness verifying critical DB/cache connections before accepting routed traffic).
2. **Structured JSON Logging & Secret Redaction:**
   - Emit structured JSON logs with consistent fields (`timestamp`, `level`, `msg`, `request_id`, `method`, `path`, `status`, `latency_ms`) and propagate `X-Request-Id` across downstream calls.
   - Configure logger redaction rules to strip passwords, `Authorization` headers, cookies, session tokens, API keys, encryption keys, and raw sensitive PII.
3. **Standardized Error Format (`application/problem+json`):**
   - Map domain errors to consistent RFC 9457 `application/problem+json` responses with stable machine-readable error codes, HTTP status codes, and `request_id` correlation.
   - Set explicit timeouts on every outbound HTTP client and database query derived from the incoming request context.
<!-- /level -->

<!-- level: L4 -->
## Enterprise Reliability & Governance (L4)

1. **Distributed Tracing & Fault Isolation:**
   - Propagate W3C Trace Context (`traceparent`/`tracestate`) across inbound requests, background jobs, and outbound RPC/HTTP calls.
   - Protect downstream dependencies with bounded concurrency limits, circuit breakers, and explicit load-shedding rules documented in `BACKEND_SPEC.md`.
2. **Architectural Boundary Governance:**
   - Record breaking public API changes, new service boundaries, and major concurrency or persistence shifts in `docs/adr/` before implementation.
<!-- /level -->

<!-- checklist -->
- [ ] Environment configuration is centralized, validated fail-fast on startup, and documented in `.env.example` without printing secrets
- [ ] All HTTP inputs are validated at the boundary, monetary math avoids binary floats, passwords use Argon2id/bcrypt, and raw DB errors or stack traces never leak to clients
- [ ] Server enforces explicit HTTP timeouts, request body limits, graceful `SIGTERM`/`SIGINT` shutdown, and separates DB migrations from HTTP startup
<!-- level: L3+ -->
- [ ] Multi-stage non-root Dockerfile, `/healthz` and `/readyz` endpoints, structured JSON logs with secret redaction, and RFC 9457 `application/problem+json` error mapping are active
<!-- /level -->
<!-- level: L4 -->
- [ ] W3C Trace Context propagation, dependency fault isolation, and `docs/adr/` governance are enforced for breaking backend changes
<!-- /level -->
