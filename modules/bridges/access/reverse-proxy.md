---
id: bridges/access/reverse-proxy
domain: bridge
group: access
title: Same-Origin Reverse Proxy (/api/*)
description: Reverse proxy routes browser traffic to frontend and backend under one shared origin, eliminating CORS while keeping clean separation
order: 22
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - bridges/access/direct-api
  - bridges/access/bff
  - bridges/access/baas-direct
  - bridges/access/api-gateway
---

<!-- target: frontend -->
## Network Access Path: Same-Origin Reverse Proxy (Frontend)

1. **Relative `/api/*` Requests Without CORS:**
   - Send browser API requests to relative same-origin paths (`/api/...`) so cookies, TLS termination, and origin checks work seamlessly with zero cross-origin preflight overhead.
   - For server-side rendering (SSR/RSC) fetches running inside the same host/network, call the internal backend URL (`INTERNAL_API_URL`) directly while forwarding the incoming session cookie and `X-Request-Id`.

<!-- checklist -->
- [ ] Browser requests target relative `/api/*` paths under the shared origin with zero cross-origin CORS assumptions
- [ ] SSR/server-side calls use internal backend addressing while propagating session cookies and `X-Request-Id`

<!-- target: backend -->
## Network Access Path: Same-Origin Reverse Proxy (Backend)

1. **Trusted Proxy Headers & Same-Origin Verification:**
   - Trust `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Forwarded-Host` strictly from the reverse proxy IP/subnet.
   - Verify `Origin`/`Referer` on cookie-authenticated mutations (`POST`/`PUT`/`PATCH`/`DELETE`) and disable permissive wildcard CORS policies.

<!-- checklist -->
- [ ] Backend trusts forwarded client IP/protocol headers strictly from the reverse proxy IP/subnet
- [ ] Cookie-authenticated mutations verify same-origin headers and avoid permissive wildcard CORS

<!-- target: ops -->
## Same-Origin Reverse Proxy Routing (Ops)

1. **Deterministic Path Routing & Private Upstreams:**
   - Route `/api/*` to the private backend upstream and `/*` to the frontend upstream from a single public HTTPS reverse proxy (Caddy/Nginx), keeping both upstream containers bound to private/loopback networks only.
   - Forward `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Request-Id`, and tune proxy timeouts/buffering for long-lived streams (SSE/WebSocket) or file uploads if active.

<!-- checklist -->
- [ ] Reverse proxy routes `/api/*` to backend and `/*` to frontend over private/loopback upstreams under one HTTPS origin
- [ ] Proxy forwards `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Request-Id` with appropriate timeouts
