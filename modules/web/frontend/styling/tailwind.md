---
id: frontend/styling/tailwind
domain: frontend
group: styling
title: Tailwind CSS
description: Utility-first CSS architecture backed by semantic design tokens, composable class merging, and zero arbitrary color drift
order: 50
disciplines:
  - web
min_level: L1
max_level: L4
conflicts:
  - frontend/styling/css-modules
---

## Styling System: Tailwind CSS

1. **Semantic Design Tokens Over Raw Hex Values:**
   - Define palette colors, typography scale, spacing rhythm, and surface tokens in the Tailwind theme (`@theme` / `tailwind.config.*`) and CSS custom properties.
   - Avoid scattering arbitrary hex values (`bg-[#3b82f6]`, `text-[#64748b]`) directly in component templates; reference semantic tokens (`bg-surface`, `text-muted`, `border-subtle`) so theming and dark mode stay consistent.
2. **Safe Class Composition & Static Class Names:**
   - Use a single class-merging helper (`cn(...)` combining `clsx` + `tailwind-merge`) for conditional variants and prop overrides.
   - **Never** construct dynamic class names by string interpolation (`bg-${color}-500`), which breaks static content scanning; map variant keys to complete literal class strings via an explicit lookup object or CVA (`class-variance-authority`).
3. **Avoid `@apply` Bloat & Unscoped Overrides:**
   - Reserve `@layer base` for base HTML defaults and focus-visible rules; keep component styling in reusable React/Astro components rather than duplicating long `@apply` utility walls in global CSS.

<!-- checklist -->
- [ ] Brand colors, typography, and surface tokens are declared in Tailwind theme/CSS variables rather than scattered arbitrary hex values
- [ ] Dynamic variants map to static literal Tailwind classes using a shared `cn()` helper (zero interpolated class names)
- [ ] Global CSS stays minimal and avoids duplicating component styles via sprawling `@apply` blocks
