---
id: frontend/components/headless-owned
domain: frontend
group: components
title: Headless Owned Primitives (shadcn / Radix / Ark UI)
description: Accessible unstyled primitives wrapped in project-owned components for full design control, keyboard compliance, and zero vendor lock-in
order: 60
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - frontend/components/enterprise-ui-kit
  - frontend/components/shared-design-system
---

## Component Layer: Headless Owned Primitives

1. **Use Proven Accessible Primitives for Complex Widgets:**
   - Build interactive overlay and composite controls (Dialog, Popover, Dropdown Menu, Select, Combobox, Tabs, Accordion, Toast) on top of accessible headless primitives (Radix UI, Ark UI, React Aria, or shadcn/ui) rather than hand-rolling focus trapping, roving tabindex, and ARIA state attributes from scratch.
2. **Wrap Primitives Once in Project-Owned Atoms/Molecules:**
   - Import raw headless primitives only inside your owned primitive layer (`src/components/atoms/` or `src/components/ui/`). Feature components and templates import your wrapped components so styling, focus rings, and variants stay uniform everywhere.
3. **Preserve Accessibility Props & Keyboard Behavior:**
   - Forward `ref`, `aria-*`, and keyboard handlers cleanly through wrapper components; never strip out accessible labels, Escape-to-close behavior, or visible focus styles when customizing visuals.

<!-- checklist -->
- [ ] Complex interactive controls (modals, menus, selects, tabs) are backed by accessible headless primitives
- [ ] Feature screens import project-owned wrapper components rather than raw primitive packages directly
- [ ] Wrapper components forward refs/ARIA attributes and preserve keyboard navigation and Escape handling
