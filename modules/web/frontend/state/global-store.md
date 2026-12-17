---
id: frontend/state/global-store
domain: frontend
group: state
title: Client Global UI Store (Zustand / Signals)
description: Lean client-only UI state management strictly isolated from server cache, URL state, and sensitive auth credentials
order: 73
disciplines:
  - web
min_level: L2
max_level: L4
---

## State Management: Client Global UI Store

1. **Strict Scope Boundary (Client UI State Only):**
   - Use a global store (Zustand or equivalent) **only** for genuinely cross-tree ephemeral UI state (sidebar collapse state, multi-step wizard draft, active modal stack, toast queue, local client-side cart draft).
   - **Never** duplicate server-fetched entity lists into a global store (use TanStack Query or RSC) and **never** store shareable filter/sort/pagination state in a global store instead of URL `searchParams`.
2. **Atomic Selectors & Zero Secret Persistence:**
   - Subscribe components to narrow atomic selectors (`useUiStore((s) => s.sidebarOpen)`) to prevent unnecessary full-tree re-renders.
   - **Never** persist authentication tokens, session secrets, or regulated PII into `localStorage` via store persistence middleware.
3. **Explicit Reset on Session Change:**
   - Provide a `reset()` action on any store holding user-scoped draft state and invoke it cleanly on logout or tenant switch.

<!-- checklist -->
- [ ] Global store holds only cross-tree client UI state (never duplicates server data cache or URL filter state)
- [ ] Components consume narrow atomic selectors and never persist tokens or PII in `localStorage`
- [ ] User-scoped stores expose and run a clean `reset()` on logout or tenant change
