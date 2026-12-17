---
id: backend/framework/python-fastapi
domain: backend
group: framework
title: Python + FastAPI
description: Async Python HTTP transport layer built on FastAPI and Pydantic v2 with strict async hygiene, lifespan shutdown, and domain isolation
order: 27
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - lang:python
conflicts:
  - backend/framework/go-nethttp
  - backend/framework/go-gin
  - backend/framework/go-echo
  - backend/framework/go-chi
  - backend/framework/go-fiber
  - backend/framework/node-nestjs
  - backend/framework/node-hono
  - backend/framework/rust-axum
---

## Backend Framework: Python + FastAPI

Use **FastAPI** with **Pydantic v2** and pinned dependency locking (`uv` or `poetry`) strictly at the HTTP transport boundary while keeping domain logic framework-agnostic:

1. **Lifespan Management, Settings & Async Hygiene:**
   - Pin Python (`>=3.12`) and dependencies in `pyproject.toml` + committed lockfile (`uv.lock` or `poetry.lock`).
   - Validate all environment variables fail-fast via `pydantic-settings` (`BaseSettings`) at startup.
   - Use FastAPI's `@asynccontextmanager` `lifespan` handler (never deprecated `@app.on_event`) to initialize and gracefully close async DB engines, Redis pools, and `httpx.AsyncClient` instances on `SIGTERM`/`SIGINT`.
   - **Critical async rule:** Never call blocking synchronous I/O (`requests`, blocking DB drivers, heavy CPU loops) inside `async def` route handlers; use async libraries (`httpx`, async DB drivers) or offload explicitly via `anyio.to_thread.run_sync`.
2. **Middleware Order & Response Safety:**
   - Register ASGI middleware cleanly: `RequestID` -> structured JSON logger (`structlog`) -> `BodySizeLimit` -> `SecurityHeaders` -> `RateLimit` -> `Depends(get_current_actor)` / RBAC dependencies on protected routers.
   - Always declare explicit Pydantic `response_model` schemas on routes so ORM models or internal fields (`password_hash`) can never be serialized accidentally.
   - Run production ASGI servers (`uvicorn` / `gunicorn` with `uvicorn.workers.UvicornWorker`) with explicit worker counts, `--proxy-headers` restricted to trusted proxy IPs, and graceful timeout settings.
3. **Transport Isolation:**
   - Routers (`router.py`) only accept validated Pydantic schemas and `Depends(...)` collaborators, invoke pure domain services, and return response DTOs.
   - **Red line:** `service` and `repository` modules must never import `fastapi.Request`, `fastapi.Response`, or raise `HTTPException` directly; raise typed domain exceptions instead.

<!-- level: L3+ -->
4. **Centralized Exception Handlers (`application/problem+json`):**
   - Register FastAPI exception handlers for domain exceptions, `RequestValidationError`, and unhandled `Exception` to return RFC 9457 `application/problem+json` with `request_id`, suppressing raw tracebacks in responses.
   - Enforce `ruff` (lint/format) and static type checking (`mypy --strict` or `pyright`) in CI.
<!-- /level -->

<!-- checklist -->
- [ ] Dependencies are locked (`uv.lock`/`poetry.lock`), env vars validate via `pydantic-settings`, and resources open/close in FastAPI `lifespan`
- [ ] `async def` routes never perform blocking I/O and every endpoint defines an explicit Pydantic `response_model`
- [ ] `service` and `repository` modules raise domain exceptions and never import `fastapi` HTTP transport primitives
<!-- level: L3+ -->
- [ ] Custom FastAPI exception handlers emit `application/problem+json` with `request_id`, and `ruff` + static type checks pass cleanly
<!-- /level -->
