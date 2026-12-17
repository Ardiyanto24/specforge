---
id: bridges/access/bff
domain: bridge
group: access
title: BFF (Backend-for-Frontend)
description: Browser talks exclusively to Next.js server routes/RSC which forward requests to a private backend API with zero browser CORS
order: 21
disciplines:
  - web
min_level: L2
max_level: L4
requires:
  - fe:nextjs
conflicts:
  - bridges/access/direct-api
  - bridges/access/reverse-proxy
  - bridges/access/baas-direct
  - bridges/access/api-gateway
  - frontend/framework/react-vite
  - frontend/framework/native-web
---

<!-- target: frontend -->
## Network Access Path: BFF (Frontend)

Browser clients **never** call the private backend API directly; all requests flow through Next.js RSC, Server Actions, or `src/app/api/**` Route Handlers:

```text
Browser --(HttpOnly cookie)--> Next.js Server (BFF) --(private network + service auth)--> Backend API
```

1. **Server-Only Backend URL:**
   - **Never** define `NEXT_PUBLIC_API_URL` pointing to the private backend. Use server-only `API_URL` read exclusively inside server modules (`import "server-only"`).
2. **Thin BFF Proxy Without Business Logic:**
   - Keep BFF Route Handlers thin: read the `HttpOnly` session cookie, forward auth and BFF service credentials along with `X-Forwarded-For`, `User-Agent`, and `X-Request-Id` to the backend, and return the backend response without duplicating domain rules.
3. **Mandatory Origin/Referer CSRF Guard on Mutations:**
   - Every mutating BFF Route Handler (`POST`, `PUT`, `PATCH`, `DELETE`) must verify that the `Origin` header (or `Referer` fallback) matches the exact application host origin.

<!-- checklist -->
- [ ] Zero `NEXT_PUBLIC_API_URL` references to the private backend; server calls use server-only `API_URL`
- [ ] BFF Route Handlers stay thin (zero business logic) and propagate `X-Forwarded-For`, `User-Agent`, and `X-Request-Id`
- [ ] All mutating BFF handlers verify `Origin`/`Referer` against the exact app origin

<!-- target: backend -->
## BFF Request Trust Boundary (Backend)

1. **Verify BFF Service Credential:**
   - Bind the backend API on a private network and reject (`401`/`403`) requests lacking valid BFF service authentication (rotated shared service secret header or mTLS), except explicitly allowlisted healthchecks and public inbound webhooks.
2. **Trusted Proxy & Disabled Browser CORS:**
   - Configure trusted proxy IP extraction strictly for the BFF server IP/subnet so spoofed `X-Forwarded-For` headers cannot bypass rate limits or poison audit logs.
   - Keep browser CORS middleware **disabled** on the private backend API since browsers never call it directly.

<!-- checklist -->
- [ ] Backend middleware validates BFF service credentials and rejects direct unauthorized calls
- [ ] Browser CORS middleware is disabled and trusted proxy extraction allows only the BFF server IP/subnet

<!-- target: ops -->
## BFF Private Network Isolation (Ops)

1. **Zero Public Port on Backend API:**
   - Expose only the frontend/BFF service to the public internet (`80`/`443`). Keep backend API containers strictly on a private network with zero published host ports (except tightly allowlisted inbound webhook routes at the reverse proxy if needed).
   - Provision `BFF_SERVICE_SECRET` (or mTLS certificates) as a runtime server-only secret shared across BFF and backend and document the variable name in `.env.example`.

<!-- checklist -->
- [ ] Backend API runs strictly on a private network with no public internet port exposure
- [ ] `BFF_SERVICE_SECRET` is injected as a runtime secret in both BFF and backend and documented in `.env.example`
