---
id: frontend/framework/astro
domain: frontend
group: framework
title: Astro (Islands Architecture)
description: Content-first multi-page framework shipping zero client JavaScript by default with opt-in interactive islands and optional SSR adapters
order: 23
disciplines:
  - web
min_level: L1
max_level: L4
provides:
  - fe:astro
  - fe:ssr-capable
conflicts:
  - frontend/framework/nextjs
  - frontend/framework/react-vite
  - frontend/framework/native-web
  - frontend/state/rsc-server-fetch
---

## UI Framework: Astro (Islands Architecture)

1. **Zero-JS Default & Explicit Island Hydration:**
   - Keep pages and structural layouts as `.astro` components rendering pure HTML on the server/build with zero browser JavaScript shipped by default.
   - Hydrate interactive framework islands (React/Preact/Vue/Svelte) only when client interactivity is actually needed, choosing the narrowest hydration directive (`client:visible` or `client:idle` before `client:load`; avoid unnecessary `client:only`).
2. **Typed Content Collections & Asset Optimization:**
   - Store structured file-based content (Markdown, MDX, JSON, YAML) in Astro Content Collections with strict Zod schemas (`src/content.config.ts`) so missing frontmatter or invalid dates fail the build immediately.
   - Use `astro:assets` (`<Image />` / `<Picture />`) for local and allowlisted remote images to emit responsive formats with explicit dimensions and zero CLS.
3. **Safe Template Rendering:**
   - Never pass untrusted user or external strings into `set:html`; rely on Astro's default HTML escaping or sanitize strictly with an allowlist sanitizer before rendering.

<!-- level: L2+ -->
4. **Hybrid / On-Demand Server Routes:**
   - Keep static pages prerendered (`export const prerender = true`) and opt into server-rendered routes or endpoints (`src/pages/api/*`) only where dynamic data or authenticated sessions require server execution.
   - Validate all incoming request payloads on Astro endpoints with Zod and enforce strict server-side auth/CSRF checks on mutations.
<!-- /level -->

<!-- checklist -->
- [ ] Pages remain `.astro` zero-JS by default and interactive islands use the narrowest hydration directive (`client:visible`/`client:idle` before `client:load`)
- [ ] File-based content uses Astro Content Collections with Zod schema validation and `astro:assets` optimizes images with explicit dimensions
- [ ] Untrusted strings are never passed to `set:html`
<!-- level: L2+ -->
- [ ] Dynamic server endpoints validate payloads with Zod and keep static routes prerendered where possible
<!-- /level -->
