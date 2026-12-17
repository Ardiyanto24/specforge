---
id: observability/signals/frontend-rum-vitals
domain: observability
group: signals
title: Frontend RUM & Core Web Vitals Signals
description: Real User Monitoring capturing p75 LCP, INP, CLS, TTFB, client API latency, and browser JavaScript errors grouped by route template and device class
order: 33
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Monitored Signals: Frontend RUM & Core Web Vitals

Measure actual end-user browser performance across real mobile devices and networks rather than relying solely on synthetic local checks:

1. **Core Web Vitals at `p75` by Route Template:**
   - Collect **LCP** (Largest Contentful Paint), **INP** (Interaction to Next Paint), **CLS** (Cumulative Layout Shift), and **TTFB** (Time to First Byte) via the browser `web-vitals` instrumentation and report them aggregated at `p75` grouped by normalized route template and device class (`mobile` vs `desktop`).
   - Track performance regressions per frontend release version so a heavy script or layout shift introduced in a deploy is detected immediately.
2. **Client Network & Privacy-Safe Collection:**
   - Capture client-perceived API request failures/timeouts and slow asset downloads while stripping query parameters that might contain tokens or PII.
   - Sample RUM beacons responsibly on high-traffic public pages and honor browser privacy/consent settings documented in `SECURITY_SPEC.md`.

<!-- checklist -->
- [ ] Real User Monitoring tracks `p75` LCP, INP, CLS, and TTFB grouped by route template, device class, and release version
- [ ] RUM collection strips sensitive URL query parameters, uses bounded sampling, and respects user consent policies
