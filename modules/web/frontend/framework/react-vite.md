---
id: frontend/framework/react-vite
domain: frontend
group: framework
title: React + Vite (SPA)
description: Fast client-side React single-page application bundled with Vite, supporting CSR and static build output
order: 21
disciplines:
  - web
min_level: L1
max_level: L4
provides:
  - fe:react-vite
conflicts:
  - frontend/framework/nextjs
  - frontend/framework/native-web
  - frontend/framework/astro
  - frontend/rendering/ssr
  - frontend/rendering/isr
  - frontend/rendering/hybrid-per-route
  - bridges/access/bff
  - frontend/state/rsc-server-fetch
---

## UI Framework: React + Vite (SPA)

1. **Client-Side Architecture & Explicit Code Splitting:**
   - Keep `src/main.tsx` minimal (root mount, global providers, router) and lazy-load secondary routes with `React.lazy` + `<Suspense>` so initial bundle size stays lean.
   - Separate routing configuration (`src/routes/`), reusable UI (`src/components/`), and domain/API modules (`src/features/` or `src/lib/`).
2. **Environment Variable Discipline (`VITE_*`):**
   - Remember that every `VITE_*` variable is compiled into public browser JavaScript. **Never** place private secrets, service role keys, or admin credentials in `VITE_*` variables.
   - Validate required `VITE_*` variables at startup (e.g. via a small typed config module) so missing config fails loudly rather than silently producing `undefined` URLs.
3. **SPA Routing Fallback & Document Metadata:**
   - Configure the hosting layer (CDN/proxy/static host) with SPA history fallback to `index.html` for client-routed paths while returning proper 404 responses for missing static assets (`/assets/*`).
   - Update `<title>` on route changes so browser tabs, history, and screen readers reflect the active view.

<!-- level: L3+ -->
4. **Route Guards & Error Boundaries:**
   - Wrap route trees in React Error Boundaries with clear recovery actions so an uncaught render failure in one view does not white-screen the entire app.
   - Treat client-side auth route guards as UX convenience only; all authorization decisions must be enforced by the backend API or BaaS security policies.
<!-- /level -->

<!-- checklist -->
- [ ] Secondary routes are code-split via `React.lazy` + `<Suspense>` and `<title>` updates per route
- [ ] No private secrets exist in `VITE_*` variables and startup validates required public env config
- [ ] Hosting configures SPA fallback to `index.html` without masking missing static asset 404s
<!-- level: L3+ -->
- [ ] Route trees are protected by React Error Boundaries and client auth guards are backed by server-side authorization
<!-- /level -->
