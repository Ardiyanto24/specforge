---
id: frontend/state/tanstack-query
domain: frontend
group: state
title: TanStack Query (Client Server-State)
description: Centralized client-side async caching, deterministic query key factories, optimistic rollback, and zero manual useEffect fetch boilerplate
order: 71
disciplines:
  - web
min_level: L2
max_level: L4
---

## State & Data Fetching: TanStack Query

1. **Zero Raw `useEffect` Fetch Boilerplate:**
   - Route all client-side server data fetching and mutations through TanStack Query (`useQuery`, `useMutation`) rather than ad-hoc `useEffect` + `useState` chains that suffer from race conditions and stale closures.
   - Never copy query results into redundant `useState` or global UI stores; derive display data directly from the query result.
2. **Typed Query Key Factories:**
   - Centralize query keys per feature module (e.g. `ordersKeys.list(filters)`, `ordersKeys.detail(id)`) so cache invalidation (`queryClient.invalidateQueries`) is deterministic and typo-proof.
   - Configure sensible defaults (`staleTime`, retry excluding `4xx` client errors, `AbortSignal` cancellation passed to `fetch`).
3. **Mutation Integrity & Auth Reset:**
   - Invalidate or update relevant cache keys in `onSuccess`/`onSettled`; if using optimistic updates, always snapshot previous state and roll back on `onError`.
   - Call `queryClient.clear()` on user logout or tenant/account switch so cached data from a previous session never flashes to another user.

<!-- checklist -->
- [ ] Client-side API reads and writes use TanStack Query with centralized typed query-key factories (no raw `useEffect` fetching)
- [ ] Retry policy skips non-retryable `4xx` responses and forwards `AbortSignal` to fetch calls
- [ ] Logout or account switching clears `queryClient` cache completely
