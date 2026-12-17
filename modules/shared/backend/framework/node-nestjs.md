---
id: backend/framework/node-nestjs
domain: backend
group: framework
title: Node.js (TypeScript) + NestJS
description: Structured TypeScript backend using NestJS DI modules, strict ValidationPipe, global ExceptionFilter, and graceful shutdown hooks
order: 25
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
  - backend/framework/node-hono
  - backend/framework/python-fastapi
  - backend/framework/rust-axum
---

## Backend Framework: Node.js (TypeScript) + NestJS

Use **NestJS** with strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) and `pnpm` while keeping domain logic cleanly decoupled from HTTP decorators:

1. **Bootstrap, Validation & Security Baseline:**
   - Pin Node.js LTS (`>=20`) in `package.json` `engines` and `Dockerfile`, and standardize on `pnpm`.
   - Register a global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` (or a Zod validation pipe) so unexpected fields are rejected at the boundary.
   - Configure explicit HTTP body size limits, `helmet` security headers, trusted proxy settings (`trust proxy` when behind reverse proxy/LB), and `app.enableShutdownHooks()` so `OnModuleDestroy` closes DB pools and workers cleanly on `SIGTERM`/`SIGINT`.
2. **Request Pipeline Order:**
   - Keep NestJS lifecycle responsibilities distinct and ordered: HTTP Middleware (`RequestID`, `pino-http` structured logger, body limit) -> Guards (`AuthGuard`, `RolesGuard`/`PermissionsGuard`) -> Interceptors (correlation, safe response mapping) -> Pipes (DTO validation) -> Controller -> Global ExceptionFilter.
3. **Controller vs Service Separation:**
   - Controllers remain thin: extract validated DTOs and authenticated principal, call the domain service, and return response DTOs (never return raw ORM entities containing `passwordHash` or internal fields).
   - Avoid circular module dependencies (`forwardRef` is a design smell; introduce explicit domain interfaces or events instead).

<!-- level: L3+ -->
4. **Global Problem Details `ExceptionFilter` (`application/problem+json`):**
   - Implement a single global `@Catch()` `ExceptionFilter` that maps domain exceptions and `HttpException` to RFC 9457 `application/problem+json` with `request_id`, redacting stack traces and raw database errors in non-local environments.
<!-- /level -->

<!-- checklist -->
- [ ] Strict TypeScript (`strict: true`), `pnpm`, global whitelist `ValidationPipe` (or Zod pipe), and `app.enableShutdownHooks()` are configured
- [ ] Controllers never return raw ORM entities with sensitive columns and avoid circular `forwardRef` dependencies
- [ ] Request pipeline enforces explicit body limits, proxy trust, and `pino` structured logging with secret redaction
<!-- level: L3+ -->
- [ ] Global `ExceptionFilter` translates all domain and HTTP errors into `application/problem+json` with `request_id`
<!-- /level -->
