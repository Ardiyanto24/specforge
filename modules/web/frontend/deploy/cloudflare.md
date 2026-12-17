---
id: frontend/deploy/cloudflare
domain: frontend
group: deploy
title: Cloudflare Pages / Workers
description: Edge-first deployment on Cloudflare Pages or Workers with strict Web Standards runtime compatibility and zero Node-only leaks
order: 94
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - frontend/deploy/static-hosting
  - frontend/deploy/docker
  - frontend/deploy/vps-direct
  - frontend/deploy/vercel
---

## Frontend Deployment: Cloudflare Pages / Workers

1. **Edge Runtime & Web Standards Compatibility:**
   - Target standard Web APIs (`fetch`, `Request`, `Response`, `crypto.subtle`, `TextEncoder`) for server/edge functions and enable `nodejs_compat` in `wrangler.toml`/`wrangler.jsonc` only when explicitly needed.
   - Avoid Node-only filesystem APIs (`node:fs`) or long-lived TCP pools inside Worker isolates; use HTTP/edge-compatible drivers or Cloudflare bindings (`D1`, `KV`, `R2`, Hyperdrive).
2. **Bindings, Secrets & Wrangler Discipline:**
   - Commit non-secret routing, compatibility dates, and binding names in `wrangler.toml`/`wrangler.jsonc`, while injecting all secrets via `wrangler secret put` or Cloudflare dashboard environment settings (never commit `.dev.vars` or real tokens).
3. **Edge Cache & Security Headers:**
   - Configure `_headers` / Worker response headers for immutable static assets, `private, no-store` on authenticated responses, and baseline security headers (`X-Content-Type-Options`, `Referrer-Policy`, `CSP`).

<!-- checklist -->
- [ ] Edge server code relies on Web Standards APIs (or explicit `nodejs_compat`) with zero filesystem/long-lived socket assumptions
- [ ] Secrets are managed via Cloudflare secrets (`.dev.vars` gitignored) and `wrangler.*` pins compatibility date and environment bindings
- [ ] Static vs authenticated cache headers and baseline security headers are enforced at the edge
