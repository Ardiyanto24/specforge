---
id: frontend/deploy/vercel
domain: frontend
group: deploy
title: Vercel Managed Platform
description: Managed frontend hosting with preview deployments, framework-native ISR/SSR caching, and strict environment scoping
order: 93
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - frontend/deploy/static-hosting
  - frontend/deploy/docker
  - frontend/deploy/vps-direct
  - frontend/deploy/cloudflare
---

## Frontend Deployment: Vercel

1. **Strict Environment Variable Scoping:**
   - Separate `Development`, `Preview`, and `Production` environment variables cleanly in Vercel project settings so preview PR deployments **never** point to production databases or live payment gateways.
   - Mark private server secrets without `NEXT_PUBLIC_` / `VITE_` prefixes and mirror every required variable name (without values) in `.env.example`.
2. **Serverless / Edge Runtime Discipline:**
   - Keep Server Actions and Route Handlers stateless (no local disk persistence or in-memory rate-limit counters that reset per invocation) and explicitly declare runtime (`nodejs` vs `edge`) when Node-only crypto/SDK libraries are needed.
3. **Preview Protection & Header Configuration:**
   - Configure `vercel.json` / `next.config.*` security headers, restrict preview deployments from search engine indexing (`X-Robots-Tag: noindex`), and enforce explicit function timeouts (`maxDuration`) where needed.

<!-- checklist -->
- [ ] Preview and Production environments use strictly separated variables and never share production credentials
- [ ] Route Handlers and Server Actions remain stateless with explicit `nodejs`/`edge` runtime selection
- [ ] Security headers and `noindex` preview protection are configured cleanly
