---
id: frontend/framework/native-web
domain: frontend
group: framework
title: Native Web (HTML / CSS / JS)
description: Zero-framework standards-based HTML, CSS, and vanilla JavaScript/TypeScript for ultra-fast static sites and lightweight widgets
order: 22
disciplines:
  - web
min_level: L1
max_level: L3
provides:
  - fe:native-web
conflicts:
  - frontend/framework/nextjs
  - frontend/framework/react-vite
  - frontend/framework/astro
  - frontend/rendering/ssr
  - frontend/rendering/isr
  - frontend/rendering/hybrid-per-route
  - bridges/access/bff
  - frontend/state/rsc-server-fetch
---

## UI Framework: Native Web (HTML / CSS / Vanilla JS)

1. **Progressive Enhancement First:**
   - Deliver complete readable content and primary navigation in semantic HTML before any JavaScript runs.
   - Use native browser primitives (`<dialog>`, `<details>/<summary>`, native form validation, CSS `:focus-visible`, CSS custom properties) before writing custom JS widgets.
2. **Modular ES Scripts & Safe DOM Manipulation:**
   - Load scripts with `<script type="module">` (deferred by default) so parsing HTML is never render-blocked.
   - Update DOM text with `textContent` and construct elements via `document.createElement` / `<template>`; **never** interpolate user or API strings into `innerHTML` or `outerHTML`.
   - Bind event listeners cleanly with `addEventListener` (avoid inline `onclick="..."` handlers so strict CSP policies remain viable).
3. **Predictable Asset Organization:**
   - Separate `styles/`, `scripts/`, and `assets/` cleanly, optimize images (`webp`/`avif` with `width`/`height` and `loading="lazy"` below the fold), and avoid shipping unminified megabyte bundles.

<!-- level: L2+ -->
4. **Type-Checked Scripts & State Hygiene:**
   - Prefer TypeScript (or JSDoc `@ts-check`) for interactive modules and centralize fetch wrappers with explicit timeout (`AbortController`) and `loading`/`empty`/`error` DOM state transitions.
<!-- /level -->

<!-- checklist -->
- [ ] Core content and navigation work in semantic HTML with `<script type="module">` and zero inline event handlers
- [ ] Dynamic DOM updates use `textContent` / DOM APIs with zero untrusted `innerHTML` interpolation
- [ ] Native browser primitives (`<dialog>`, `<details>`, native forms) are preferred over redundant JS reimplementations
<!-- level: L2+ -->
- [ ] Interactive scripts are type-checked and centralize fetch wrappers with timeouts and `loading`/`empty`/`error` states
<!-- /level -->
