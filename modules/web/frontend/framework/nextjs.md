---
id: frontend/framework/nextjs
domain: frontend
group: framework
title: Next.js (App Router)
description: React App Router framework supporting static export, SSR/ISR, React Server Components, Route Groups, and BFF route handlers
order: 20
disciplines:
  - web
min_level: L1
max_level: L4
provides:
  - fe:nextjs
  - fe:ssr-capable
conflicts:
  - frontend/framework/react-vite
  - frontend/framework/native-web
  - frontend/framework/astro
---

## UI Framework: Next.js (App Router)

1. **App Router Default Server Components:**
   - Treat every `layout.tsx`, `page.tsx`, and non-interactive component under `src/app/` as a React Server Component (RSC) by default.
   - Add `'use client'` only on leaf components that genuinely require browser APIs, event handlers, or local React state (`useState`, `useEffect`). Never mark root `layout.tsx` or full page Templates as `'use client'`.
2. **Media & Routing Hygiene:**
   - Use `next/image` with explicit `width`/`height` (or `fill` inside a sized container) and an explicit `images.remotePatterns` allowlist in `next.config.*`.
   - Use `next/link` for internal navigation and avoid raw `<a>` tags for intra-app routes.

<!-- level: L1 -->
3. **Static Export Mode (L1):**
   - When deploying as an L1 static site, enable `output: "export"` in `next.config.*`, keep all pages build-time static, and avoid runtime server APIs (`headers()`, `cookies()`, Route Handlers) that break static export.
<!-- /level -->

<!-- level: L2+ -->
3. **Route Groups & Boundary Files (`src/app/`):**
   ```text
   src/app/
   ├── (public)/              # Public marketing/content layout
   ├── (app)/                 # Authenticated application route group
   ├── api/                   # Route Handlers (when BFF or server endpoints are active)
   ├── loading.tsx
   ├── error.tsx
   └── not-found.tsx
   ```
   - Provide `loading.tsx`, `error.tsx`, and `not-found.tsx` boundaries at route-group or root levels so failures never show blank screens.
   - Dynamic routes (`[slug]`, `[id]`) share their parent route's organism folder with `*Detail*` naming and render `{RouteName}DetailTemplate`.
<!-- /level -->

<!-- level: L3+ -->
4. **Server-Side Route Guards & Security Headers:**
   - Enforce authentication and role guards on protected route groups (`(app)/layout.tsx` or middleware) on the server, never solely by hiding navigation links on the client.
   - Validate post-login redirect targets (`next` / `returnTo`) to allow only relative internal paths (reject protocol-relative `//evil.com` or external hosts to prevent open redirects).
   - Configure baseline security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options` / `CSP frame-ancestors`) in `next.config.*` or middleware.
<!-- /level -->

<!-- checklist -->
- [ ] Components in `src/app/` remain Server Components by default, with `'use client'` restricted strictly to interactive leaf components
- [ ] `next/image` uses explicit dimensions and an allowlisted `remotePatterns` configuration
<!-- level: L1 -->
- [ ] Static L1 builds use `output: "export"` with zero runtime-only server APIs
<!-- /level -->
<!-- level: L2+ -->
- [ ] Route groups include `loading.tsx`, `error.tsx`, and `not-found.tsx` boundaries
<!-- /level -->
<!-- level: L3+ -->
- [ ] Protected route groups enforce server-side auth/role checks, reject external open redirects, and ship baseline security headers
<!-- /level -->
