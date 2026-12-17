---
id: frontend/rendering/hybrid-per-route
domain: frontend
group: rendering
title: Hybrid Per-Route Rendering
description: Explicitly choose SSG, ISR, SSR, or CSR per route group so public pages stay fast and cacheable while private routes stay fresh and isolated
order: 34
disciplines:
  - web
min_level: L2
max_level: L4
requires:
  - fe:ssr-capable
conflicts:
  - frontend/rendering/ssg
  - frontend/rendering/csr
  - frontend/rendering/ssr
  - frontend/rendering/isr
---

## Rendering Strategy: Hybrid Per-Route

1. **Explicit Per-Route Rendering Declaration:**
   - Assign each route group an intentional rendering mode matching `FRONTEND_SPEC.md`:
     - **Public static content** (marketing, legal, docs): `SSG` (prerendered at build).
     - **Public semi-dynamic catalog/articles**: `ISR` with explicit `revalidate` interval or on-demand cache tags.
     - **Authenticated or real-time dashboards**: `SSR` (`no-store`) or protected client-fetched views (`CSR` inside an authenticated shell).
   - Never rely on accidental implicit caching; declare route caching/dynamic behavior explicitly so framework upgrades do not silently flip a private route into a cached response.
2. **Strict Cache-Control & Cookie Boundary:**
   - Keep public `SSG`/`ISR` routes free of `cookies()`/`headers()` reads so they remain cacheable at the CDN edge.
   - Force `Cache-Control: private, no-store` on every authenticated `SSR` route and isolate server-side data fetching per request.
3. **Protected Revalidation Hooks:**
   - When mutations in `(app)` change public catalog data rendered via `ISR`, trigger targeted tag/path revalidation through an authenticated server-only mechanism.

<!-- checklist -->
- [ ] Every route group declares its rendering mode (`SSG`/`ISR`/`SSR`/`CSR`) explicitly in alignment with `FRONTEND_SPEC.md`
- [ ] Public `SSG`/`ISR` routes avoid reading per-user cookies/headers, while private `SSR` routes enforce `private, no-store`
- [ ] On-demand revalidation hooks from mutations are authenticated and scoped to specific tags or paths
