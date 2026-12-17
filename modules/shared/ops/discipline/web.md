---
id: ops/discipline/web
domain: ops
group: discipline
discipline_delta: web
title: Web Infrastructure & Ops Delta
description: Strictly Web-specific operational rules (public build-var boundaries, immutable CDN asset caching, chunk-skew protection across deploys, canonical redirects, and SSR/WS draining)
order: 15
disciplines:
  - web
min_level: L2
max_level: L4
---

## Web Edge, Asset Caching & Build-Variable Hygiene

Apply these Web-specific operational rules across browser bundles, SSR runtimes, and HTTP edge proxies:

1. **Public Client Variable Boundary:**
   - Never assign server credentials, private API keys, or webhook secrets to browser-inlined variables (`NEXT_PUBLIC_*`, `VITE_*`, `PUBLIC_*`). Treat every value exposed to frontend build flags as publicly readable source code.
   - Separate build-time public variables cleanly from runtime server environment variables for SSR/BFF web containers so the same immutable image can promote cleanly across `staging` and `prod`.
2. **Static Asset Cache Headers & Chunk-Skew Protection:**
   - Serve content-hashed static assets (`/_next/static/*`, `/assets/*`, fonts) with `Cache-Control: public, max-age=31536000, immutable` and HTML/SSR entry documents with revalidated caching (`no-cache` or explicit `s-maxage` + `stale-while-revalidate`).
   - Preserve previous hashed JS/CSS chunk assets across deployment rollouts (or serve them from shared versioned CDN storage) so users with open tabs during a deploy do not encounter `404` dynamic-import crashes.

<!-- level: L3+ -->
## Web Ingress, Canonical Domains & Connection Draining (L3+)

1. **Canonical Host Redirects & HTTP/2-3 Delivery:**
   - Enforce a single canonical hostname (`apex` vs `www`) via `301`/`308` permanent redirects, enable TLS 1.2+/1.3 with Brotli/Gzip compression and HTTP/2+ at the edge proxy, and align proxy request-body size limits and timeouts with `FRONTEND_SPEC.md` and upload contracts.
2. **Graceful SSR, BFF & Realtime Connection Draining:**
   - Configure reverse-proxy upstream timeouts and `SIGTERM` drain windows so active SSR renders, BFF proxy requests, SSE streams, and WebSocket clients close or reconnect gracefully during zero-downtime rollouts.
<!-- /level -->

<!-- level: L4 -->
## Enterprise Web Origin Protection & Multi-App Routing (L4)

1. **Origin Lock-Down & Multi-App Edge Routing:**
   - Restrict public web origin servers so they accept traffic exclusively from the configured CDN/WAF/Load Balancer (via IP allowlist, mTLS origin certificates, or private tunnels), preventing attackers from bypassing WAF/rate-limits by hitting origin IPs directly.
   - Isolate routing, cache keys, and cookie domains cleanly across multiple web applications (`app.`, `admin.`, `docs.`) per `OPS_SPEC.md`.
<!-- /level -->

<!-- checklist -->
- [ ] Zero server secrets are placed in `NEXT_PUBLIC_*`, `VITE_*`, or `PUBLIC_*` build variables, and SSR runtime config stays decoupled from immutable build artifacts
- [ ] Hashed static assets use immutable long-term caching, HTML/SSR routes revalidate safely, and deploys avoid chunk-skew `404` breakage for active browser tabs
<!-- level: L3+ -->
- [ ] Canonical apex/www redirects, Brotli/Gzip + HTTP/2+, aligned upload/timeout proxy limits, and graceful SSR/SSE/WebSocket draining are configured
<!-- /level -->
<!-- level: L4 -->
- [ ] Origin web servers reject direct public bypass traffic outside the CDN/WAF/LB boundary and isolate routing/cookies cleanly across multi-app subdomains
<!-- /level -->
