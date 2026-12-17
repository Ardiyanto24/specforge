---
id: frontend/components/enterprise-ui-kit
domain: frontend
group: components
title: Enterprise UI Kit (MUI / AntD / Mantine)
description: Batteries-included enterprise component library configured with a single centralized theme, consistent density, and strict import hygiene
order: 61
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - frontend/components/headless-owned
  - frontend/components/shared-design-system
---

## Component Layer: Enterprise UI Kit

1. **Single Theme Provider & Centralized Overrides:**
   - Configure colors, typography, spacing, border radius, and default component props once in a centralized theme file (`src/theme/theme.ts`).
   - Do not scatter inline `sx` / `style` hacks or competing utility overrides across feature pages to fight the UI kit's styling system.
2. **Thin Domain Wrappers & Tree-Shakeable Imports:**
   - Wrap frequently used kit components (`AppButton`, `AppModal`, `AppDataTable`) so domain conventions (loading states, error banners, confirmation dialogs) stay consistent and vendor upgrades affect one layer instead of every screen.
   - Use tree-shakeable ESM imports and avoid importing entire icon packs into client bundles.
3. **No Mixed Competing UI Kits:**
   - Standardize on one UI kit per application. Never mix two heavy component libraries (e.g. MUI + Ant Design) in the same bundle.

<!-- checklist -->
- [ ] UI kit palette, typography, and component defaults are centralized in a single theme configuration
- [ ] Only one enterprise UI kit is installed and imports remain tree-shakeable (no full icon-pack barrel imports)
- [ ] Common domain controls use thin project wrappers for consistent loading, disabled, and confirmation behavior
