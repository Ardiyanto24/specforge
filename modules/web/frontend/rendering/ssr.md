---
id: frontend/rendering/ssr
domain: frontend
group: rendering
title: Server-Side Rendering (SSR)
description: Render fresh HTML per request on the server for dynamic, authenticated, or real-time pages with strict per-user cache isolation
order: 32
disciplines:
  - web
min_level: L2
max_level: L4
requires:
  - fe:ssr-capable
conflicts:
  - frontend/rendering/ssg
  - frontend/rendering/csr
  - frontend/rendering/isr
  - frontend/rendering/hybrid-per-route
---

## Rendering Strategy: Server-Side Rendering (SSR)

1. **Strict Cache Isolation for Personalized Responses:**
   - Every authenticated or per-user SSR response **must** emit `Cache-Control: private, no-store` (or framework dynamic no-store semantics) so CDNs and shared proxies never cache one user's HTML and serve it to another user.
   - **Never** store request-scoped user state, cookies, or session objects in module-level global variables on the Node/edge server (prevents cross-request data leaks).
2. **Bounded Server Fetch Timeouts & Parallelism:**
   - Execute independent server-side data fetches in parallel (`Promise.all` / `Promise.allSettled`) with explicit timeouts so a slow downstream service does not hang the SSR worker pool.
3. **Hydration Consistency:**
   - Keep server-rendered markup deterministic (avoid reading `window`, `localStorage`, `Math.random()`, or locale-dependent `new Date().toLocaleString()` directly during initial render without a fixed timezone/locale) to prevent hydration mismatch errors.

<!-- checklist -->
- [ ] Authenticated SSR routes emit `Cache-Control: private, no-store` and never store user data in module-level singletons
- [ ] Server-side fetches run in parallel with explicit timeouts and graceful error/degraded handling
- [ ] Initial render output is deterministic across server and client with zero hydration mismatches
