---
id: bridges/access/direct-api
domain: bridge
group: access
title: Direct API Access (Cross-Origin CORS)
description: Browser communicates directly with a public backend API origin using strict explicit CORS allowlists and preflight hygiene
order: 20
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/access/bff
  - bridges/access/reverse-proxy
  - bridges/access/baas-direct
  - bridges/access/api-gateway
---

<!-- target: frontend -->
## Network Access Path: Direct API (Frontend)

1. **Explicit Public API Base URL:**
   - Configure the public API base URL via a single validated environment variable (`NEXT_PUBLIC_API_URL` or `VITE_API_URL`) consumed only inside the centralized API client module.
   - Include `credentials: "include"` only when cookie-based cross-origin sessions are explicitly configured; otherwise send scoped bearer headers per auth transport rules.
2. **Graceful Network & CORS Failure Handling:**
   - Distinguish network/CORS failures from HTTP application errors in the client wrapper so offline or misconfigured origins present clear retryable feedback rather than uncaught `TypeError: Failed to fetch` crashes.

<!-- checklist -->
- [ ] Public API base URL is read from one validated env variable inside the central API client
- [ ] Fetch credentials mode and network/CORS error handling match the configured auth transport

<!-- target: backend -->
## Network Access Path: Direct API (Backend)

1. **Strict Explicit CORS Allowlist:**
   - Configure CORS middleware with an explicit environment-driven allowlist of trusted frontend origins (`CORS_ALLOWED_ORIGINS`), exact allowed HTTP methods, and explicit allowed headers (`Content-Type`, `Authorization`, `Idempotency-Key`, `X-Request-Id`).
   - **Never** combine `Access-Control-Allow-Origin: *` with `Access-Control-Allow-Credentials: true`, and **never** blindly reflect arbitrary `Origin` headers.
2. **Public Edge Hardening:**
   - Because the API endpoint is directly internet-reachable, enforce request body size limits, rate limiting, and schema validation on every public route before hitting business logic.

<!-- checklist -->
- [ ] Backend CORS enforces an explicit origin/method/header allowlist and never reflects arbitrary origins or combines `*` with credentials
- [ ] Publicly exposed API routes enforce body size limits, rate limits, and strict boundary input validation

<!-- target: security -->
## Direct API Exposure Guardrails (Security)

1. **Cross-Origin Trust Boundary:**
   - Audit `CORS_ALLOWED_ORIGINS` across `dev`/`staging`/`prod` so `localhost` or wildcard preview subdomains are never allowed in production CORS policies.
   - Pair cross-origin cookie auth with strict `SameSite`, `Secure`, and CSRF origin verification checks.

<!-- checklist -->
- [ ] Production `CORS_ALLOWED_ORIGINS` contains only exact trusted production origins (zero `localhost` or wildcard reflection)
- [ ] Cross-origin auth transport enforces matching TLS, `Secure` flags, and CSRF protection
