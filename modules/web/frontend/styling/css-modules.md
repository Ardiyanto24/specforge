---
id: frontend/styling/css-modules
domain: frontend
group: styling
title: CSS Modules
description: Scoped per-component CSS files using standard CSS custom properties, predictable specificity, and zero runtime style overhead
order: 51
disciplines:
  - web
min_level: L1
max_level: L4
conflicts:
  - frontend/styling/tailwind
---

## Styling System: CSS Modules

1. **Co-Located Scoped Stylesheets & Shared CSS Variables:**
   - Place each component's stylesheet (`{ComponentName}.module.css`) inside the component's own folder and import it locally.
   - Centralize color, typography, radius, elevation, and spacing tokens as CSS custom properties (`--color-surface`, `--space-4`) in a single `tokens.css` file so modules never hardcode magic colors or breakpoints.
2. **Low Specificity & Zero Global Leakage:**
   - Write flat, descriptive class selectors (`.card`, `.cardHeader`, `.isActive`) and avoid deep descendant nesting or `!important` overrides.
   - Avoid `:global(...)` escapes unless integrating a third-party widget that cannot accept scoped class names.
3. **Native Responsive & Accessibility Media Queries:**
   - Use mobile-first `min-width` media queries or container queries (`@container`), support `:focus-visible`, and honor `@media (prefers-reduced-motion: reduce)` for all non-essential transitions.

<!-- checklist -->
- [ ] Every CSS Module is co-located with its component and consumes centralized design tokens from `tokens.css`
- [ ] Selectors stay flat with zero `!important` hacks and minimal `:global(...)` escapes
- [ ] Stylesheets use mobile-first breakpoints, `:focus-visible`, and `prefers-reduced-motion` guards
