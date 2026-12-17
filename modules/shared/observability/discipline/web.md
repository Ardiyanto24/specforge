---
id: observability/discipline/web
domain: observability
group: discipline
discipline_delta: web
title: Web Observability Delta
description: Strictly Web-specific observability rules (private source maps per release, browser-to-API error reference surfacing, route-template normalization, and CDN/hydration telemetry)
order: 15
disciplines:
  - web
min_level: L3
max_level: L4
---

## Web Browser & Edge Observability Controls

Apply these Web-specific telemetry practices across browser bundles, SSR servers, and CDN edges:

1. **Private Source Maps & Release Tagging:**
   - Tag every frontend build with the exact application release version/commit SHA and upload JavaScript source maps directly to the error tracker during CI builds.
   - **Never** publish `.js.map` files publicly on production static hosting or CDN buckets; delete or withhold source maps from public build output after upload so stack traces stay readable in the error tracker without exposing source code publicly.
2. **Route-Template Normalization & UI Error Surfacing:**
   - Normalize dynamic route paths into stable templates (`/orders/[id]`, `/orgs/[slug]/settings`) in browser telemetry and SSR latency histograms to avoid cardinality explosions.
   - Surface the response `X-Request-Id` (short support reference code) inside user-facing `5xx` error states so support tickets map directly to server logs without exposing internal stack traces.
3. **Browser Runtime & Edge Cache Signals:**
   - Capture unhandled browser exceptions, React/framework Error Boundary catches, dynamic chunk-load failures after deploys, and hydration mismatches cleanly in the error tracker.
   - Track CDN/edge cache hit ratios (`HIT`/`MISS`/`STALE`) and SSR/ISR revalidation errors for public pages defined in `FRONTEND_SPEC.md`.

<!-- level: L4 -->
## Enterprise Web Telemetry Controls (L4)

1. **Session Replay Privacy Masking & Multi-App Tagging:**
   - When browser session replay is enabled, mask all input fields and sensitive DOM containers by default (`data-private`/`maskAllInputs`) and tag telemetry cleanly with `app_name` across multi-app monorepos or micro-frontends.
<!-- /level -->

<!-- checklist -->
- [ ] CI uploads frontend source maps tagged with release versions to the error tracker while keeping `.map` files unpublished on public hosting
- [ ] Frontend telemetry normalizes dynamic route parameters into route templates and error UIs display copyable `X-Request-Id` reference codes
- [ ] Unhandled browser errors, Error Boundary catches, chunk-load failures, hydration errors, and CDN/SSR cache outcomes are monitored
<!-- level: L4 -->
- [ ] Browser telemetry enforces strict input/DOM PII masking and tags events by `app_name` across multi-app surfaces
<!-- /level -->
