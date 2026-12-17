---
id: frontend/_core
domain: frontend
group: _core
title: Frontend Core
description: Core frontend engineering standards spanning L1-L4 (pnpm, semantic HTML, mobile-first a11y, safe rendering, Atomic Design, URL state, and static deploy hygiene)
order: 10
disciplines:
  - web
min_level: L1
max_level: L4
---

## Core Frontend Engineering Standards

Every frontend codebase must follow these foundational quality, accessibility, and safety rules:

1. **Single Package Manager (`pnpm`):**
   - Standardize on `pnpm` for JavaScript/TypeScript workspaces. Do not mix `package-lock.json` or `yarn.lock` lockfiles in the same repository.
2. **Mobile-First Layout & Basic Accessibility:**
   - Build responsive layouts mobile-first with zero horizontal overflow on narrow viewports and touch targets of at least 44x44px for primary actions.
   - Use semantic HTML (`<button>` for actions, `<a href>` for real navigation destinations, `<label>` associated with every form control, sequential heading levels with one `<h1>` per page).
   - Ensure full keyboard operability (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape` for modals) with clearly visible focus indicators and WCAG AA color contrast (4.5:1 for normal text, 3:1 for large text).
   - Always declare explicit `width` and `height` (or `aspect-ratio`) on images and embedded media to prevent Cumulative Layout Shift (CLS).
3. **Safe Rendering & Anti-XSS Hygiene:**
   - **Never** render unsanitized user input or untrusted API HTML via `dangerouslySetInnerHTML`, `innerHTML`, or `set:html`.
   - **Never** expose raw backend exception details, stack traces, or database error strings in the UI; map stable error codes to clear human-readable messages.
   - Do not ship dead interactive controls (buttons or links with no real handler or destination).

<!-- level: L1 -->
## Lightweight Static Hosting & Build Hygiene (L1)

For L1 static websites (where no separate `OPS_GUIDE.md` exists), apply these lightweight deployment rules:

1. **Deterministic Static Output:**
   - Verify the production build outputs clean static assets (`dist/` or `out/`) with zero broken internal links, missing images, or console errors.
   - Include a proper custom `404` page, `robots.txt`, and `sitemap.xml` when publishing public pages.
2. **Caching & Zero Server Secrets:**
   - Serve content-hashed JS/CSS/font assets with immutable long-term cache headers (`Cache-Control: public, max-age=31536000, immutable`) and HTML entry files with short/revalidated caching (`no-cache` or `must-revalidate`).
   - **Never** embed private API keys, database credentials, or secret tokens into static build variables (`NEXT_PUBLIC_*`, `VITE_*`, `PUBLIC_*`); anything bundled in static output is public.
<!-- /level -->

<!-- level: L2+ -->
## Component Reuse & Required Async UI States

1. **Search-Before-Create & Zero Duplicate Variants:**
   - Before creating a new shared UI component, inspect existing shared components first. Extend an existing component with clean optional props instead of creating `*V2`, `*New`, `*Copy`, or `*Alt` duplicates.
   - Promote a route-local component into the shared component layer once two or more routes need the same structure.
2. **Mandatory Three Async States:**
   - Every view or section fetching asynchronous data must handle all three states explicitly: `loading` (skeleton or clear loading indicator), `empty` (clear explanation plus next action when relevant), and `error` (friendly fallback copy plus a retry action).
<!-- /level -->

<!-- level: L3+ -->
## Production Component Architecture, Domain Separation & URL State

1. **Atomic Design + Folder-Per-Component:**
   ```text
   src/components/
   ├── atoms/{ComponentName}/{ComponentName}.tsx
   ├── molecules/
   │   ├── shared/{ComponentName}/        # Default location for reusable molecules
   │   └── {route-name}/{ComponentName}/  # Only when tightly coupled to one route
   ├── organisms/
   │   ├── shared/{route-group}/{ComponentName}/
   │   └── {route-name}/{RouteName}{SectionName}/
   └── templates/{RouteName}Template/{RouteName}Template.tsx  # 1 Route = 1 Template
   ```
   - **Atoms** import no other components from `src/components/` and accept pure props.
   - **Templates (1 Route = 1 Template):** route entry files orchestrate data/guards and render one Template component rather than inlining long section markup.
   - **Strict UI vs Domain/API Separation:** keep HTTP clients, schema validation, and domain mappers outside presentational components (`src/lib/` or `src/features/<domain>/`).
2. **URL State (`searchParams`) as Source of Truth:**
   - Store shareable view state (filters, search query, sort order, pagination cursor/page, active tab) in URL `searchParams` rather than ephemeral component `useState`, so browser back/forward navigation and deep-linked URLs remain deterministic.
3. **Degraded State Resilience:**
   - When non-critical secondary panels fail (e.g. recommendations or analytics widgets), render a localized degraded fallback instead of crashing the entire route with an unhandled error boundary.
<!-- /level -->

<!-- level: L4 -->
## Enterprise Frontend Governance

1. **Automated Quality & Performance Budgets:**
   - Enforce bundle-size limits, automated accessibility checks (axe/Playwright), and Core Web Vitals telemetry regression gates in CI before merging to protected branches.
2. **Architectural Boundary Discipline:**
   - Any cross-application contract change, shared design system breaking change, or micro-frontend routing change must be documented in `docs/adr/` before implementation.
<!-- /level -->

<!-- checklist -->
- [ ] Workspace uses `pnpm` without mixed `package-lock.json` or `yarn.lock` files
- [ ] Layouts are mobile-first with zero horizontal overflow, >=44px primary touch targets, semantic HTML, keyboard navigation, visible focus states, and WCAG AA contrast
- [ ] No unsanitized raw HTML injection (`dangerouslySetInnerHTML`/`innerHTML`) and no raw backend errors leaked to users
<!-- level: L1 -->
- [ ] Static build passes with zero broken links, proper `404` page, safe cache headers, and zero private secrets in public build env vars
<!-- /level -->
<!-- level: L2+ -->
- [ ] Search-Before-Create was followed with no `*V2`/`*New`/`*Copy` component duplicates, and every async view renders `loading`, `empty`, and `error` states
<!-- /level -->
<!-- level: L3+ -->
- [ ] Components follow Atomic Design folder-per-component (`1 Route = 1 Template`), UI stays decoupled from API clients, and filter/sort/pagination state lives in URL `searchParams`
<!-- /level -->
<!-- level: L4 -->
- [ ] CI enforces frontend bundle/accessibility budgets and cross-app UI boundary changes are recorded in `docs/adr/`
<!-- /level -->
