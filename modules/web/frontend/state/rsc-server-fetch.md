---
id: frontend/state/rsc-server-fetch
domain: frontend
group: state
title: RSC Server Fetch & Server Actions
description: Next.js React Server Component data fetching with server-only boundaries, explicit cache tags, and Zod-validated mutations
order: 70
disciplines:
  - web
min_level: L2
max_level: L4
requires:
  - fe:nextjs
conflicts:
  - frontend/framework/react-vite
  - frontend/framework/native-web
  - frontend/framework/astro
---

## State & Data Fetching: RSC Server Fetch

1. **Server-Only Data Access Boundary:**
   - Place server data loaders in dedicated modules marked with `import "server-only"` so accidental client imports fail at build time instead of leaking server credentials or internal URLs.
   - Fetch independent server resources in parallel (`Promise.all`) inside Server Components and pass only minimal serialized DTO props down to `'use client'` leaf components (never pass raw DB records containing password hashes or internal metadata).
2. **Explicit Caching & Revalidation:**
   - Declare explicit cache semantics per fetch (`cache: "no-store"` for authenticated/user-specific reads; `next: { revalidate, tags }` for shared public data) aligned with `FRONTEND_SPEC.md`.
   - After a successful mutation (Server Action or BFF Route Handler), call `revalidateTag` / `revalidatePath` narrowly for affected resources.
3. **Hardened Server Actions (When Used):**
   - Treat every Server Action like a public HTTP POST endpoint: authenticate the session, authorize resource ownership (anti-IDOR), and validate every argument with Zod before mutating state.
   - Return structured typed result objects (`{ ok: true, data }` / `{ ok: false, code, fieldErrors }`) for expected validation failures instead of throwing raw exceptions to the browser.

<!-- checklist -->
- [ ] Server data loaders enforce `import "server-only"`, run independent fetches in parallel, and pass minimal serialized DTOs to client components
- [ ] Authenticated reads explicitly opt out of shared caching (`no-store`) and mutations revalidate affected cache tags/paths
- [ ] Every Server Action re-verifies auth, authorization, and Zod input schemas on the server
