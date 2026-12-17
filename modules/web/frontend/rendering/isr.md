---
id: frontend/rendering/isr
domain: frontend
group: rendering
title: Incremental Static Regeneration (ISR)
description: Serve cached static HTML at edge speed while revalidating stale pages incrementally on time intervals or on-demand webhooks
order: 33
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
  - frontend/rendering/hybrid-per-route
---

## Rendering Strategy: Incremental Static Regeneration (ISR)

1. **Explicit Revalidation Policy per Route:**
   - Define concrete revalidation windows (`revalidate` seconds) or tag-based on-demand revalidation keys matching `FRONTEND_SPEC.md` rather than guessing arbitrary TTLs.
   - Protect on-demand revalidation endpoints (`/api/revalidate`) with a server-only shared secret or signed CMS/backend webhook verification so attackers cannot trigger cache-busting DoS storms.
2. **Zero Private Data in Cached Output:**
   - ISR pages are shared across all visitors. **Never** read session cookies or per-user headers inside an ISR-cached render path; hydrate user-specific badges (e.g. cart count or profile menu) client-side after load.
3. **Stale-While-Revalidate Resilience:**
   - Ensure background regeneration failures preserve the last valid cached page and log structured errors instead of replacing live public pages with 500 error screens.

<!-- checklist -->
- [ ] Every ISR route specifies an explicit TTL or tag-based revalidation strategy aligned with `FRONTEND_SPEC.md`
- [ ] On-demand revalidation endpoints require authenticated server secrets and reject unauthenticated requests
- [ ] ISR-cached render paths contain zero per-user or cookie-dependent data
