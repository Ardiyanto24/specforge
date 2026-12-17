---
id: frontend/rendering/csr
domain: frontend
group: rendering
title: Client-Side Rendering (CSR)
description: Render interactive views in the browser after loading a lean application shell, suited for authenticated apps and local utilities
order: 31
disciplines:
  - web
min_level: L1
max_level: L4
conflicts:
  - frontend/rendering/ssg
  - frontend/rendering/ssr
  - frontend/rendering/isr
  - frontend/rendering/hybrid-per-route
---

## Rendering Strategy: Client-Side Rendering (CSR)

1. **Fast Initial Shell & Explicit Loading States:**
   - Keep the initial JS entry bundle lean via route-level code splitting so time-to-interactive stays fast even on mobile networks.
   - Render meaningful loading skeletons immediately while initial data fetches resolve; avoid blank white screens or layout jumps when data arrives.
2. **Avoid Request Waterfalls:**
   - Fetch independent data dependencies in parallel (`Promise.all` or parallel query hooks) rather than chaining sequential child-component fetches on mount.
3. **Public SEO Boundary:**
   - Do not assume search engines will reliably index complex auth-gated or deeply interactive CSR views. For pages requiring strong organic SEO or social link previews (OpenGraph), prefer `ssg`, `isr`, or `hybrid-per-route`.

<!-- checklist -->
- [ ] Initial shell is code-split per route and displays structured skeletons during data fetches
- [ ] Independent client fetches execute in parallel without nested mount waterfalls
- [ ] Public SEO-critical expectations align with CSR limitations documented in the project spec
