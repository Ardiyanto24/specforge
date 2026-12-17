---
id: frontend/rendering/ssg
domain: frontend
group: rendering
title: Static Site Generation (SSG)
description: Pre-render all HTML pages at build time for maximum speed, zero server compute cost, and straightforward CDN caching
order: 30
disciplines:
  - web
min_level: L1
max_level: L4
conflicts:
  - frontend/rendering/csr
  - frontend/rendering/ssr
  - frontend/rendering/isr
  - frontend/rendering/hybrid-per-route
---

## Rendering Strategy: Static Site Generation (SSG)

1. **Deterministic Build-Time Data Fetching:**
   - Resolve all page content (Markdown, JSON, or build-time CMS fetches) deterministically during `pnpm build` so output HTML is complete without waiting for client-side API requests.
   - Fail the build explicitly if a required content source or dynamic static path generation (`generateStaticParams` / `getStaticPaths`) fails, rather than silently publishing empty pages.
2. **Zero Per-User Data in Static HTML:**
   - **Never** bake user-specific or authenticated secrets/data into statically generated HTML files. Any personalized widget on an SSG page must fetch user data client-side after authentication.
3. **Cache Headers & Rebuild Strategy:**
   - Serve immutable hashed assets with long-lived `Cache-Control` and HTML files with short revalidation or atomic CDN purge on deploy so visitors always receive consistent asset manifests.

<!-- checklist -->
- [ ] All static routes render complete HTML at build time and fail loudly on missing content data
- [ ] Zero user-specific or private data is baked into statically generated HTML
- [ ] Asset caching separates long-lived hashed assets from revalidated HTML entry files
