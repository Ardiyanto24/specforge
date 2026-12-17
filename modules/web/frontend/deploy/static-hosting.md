---
id: frontend/deploy/static-hosting
domain: frontend
group: deploy
title: Static Hosting (Pages / Netlify / Static CDN)
description: Deploy prebuilt static HTML/CSS/JS bundles to global static CDNs with immutable asset caching and clean 404/redirect rules
order: 90
disciplines:
  - web
min_level: L1
max_level: L4
conflicts:
  - frontend/deploy/docker
  - frontend/deploy/vps-direct
  - frontend/deploy/vercel
  - frontend/deploy/cloudflare
---

## Frontend Deployment: Static Hosting

1. **Pure Static Artifact Delivery:**
   - Produce a self-contained static build directory (`dist/`, `out/`, or `public/`) via `pnpm build` with zero runtime Node.js server dependency.
   - Configure host-level `_headers` / `_redirects` (or equivalent platform config) to serve `404.html` cleanly on unknown paths (or `index.html` fallback strictly for CSR SPAs without masking missing static assets).
2. **Cache & Security Headers:**
   - Apply `Cache-Control: public, max-age=31536000, immutable` for fingerprinted static assets and `Cache-Control: public, max-age=0, must-revalidate` for HTML pages.
   - Ship baseline security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` or `CSP frame-ancestors 'none'`).
3. **Zero Build-Time Secret Leakage:**
   - Never expose private keys or server credentials in static build variables; every variable read during static bundling is inspectable by end users.

<!-- checklist -->
- [ ] `pnpm build` emits a deterministic static artifact with explicit `404` / redirect rules
- [ ] Static host configures immutable caching for hashed assets, revalidated HTML, and baseline security headers
- [ ] Zero private credentials or non-public secrets exist in build-time frontend environment variables
