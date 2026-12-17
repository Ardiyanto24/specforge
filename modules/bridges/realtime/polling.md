---
id: bridges/realtime/polling
domain: bridge
group: realtime
title: Controlled HTTP Polling
description: Bounded interval polling with visibility pause, exponential backoff on failure, and ETag/conditional requests to protect backend load
order: 41
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/realtime/none
---

<!-- target: frontend -->
## Realtime Strategy: Controlled HTTP Polling (Frontend)

1. **Visibility-Aware Bounded Polling:**
   - Never use raw `setInterval(fetch, ...)` without cleanup or backoff; use TanStack Query `refetchInterval` (or a cancellable timer hook) that pauses automatically when `document.hidden` is true (`refetchIntervalInBackground: false`) and clears cleanly on unmount.
   - Prevent overlapping in-flight polls (wait for the previous request to settle before scheduling the next tick) and apply exponential backoff with jitter whenever consecutive polls return `5xx` or `429`.

<!-- checklist -->
- [ ] Polling pauses automatically when browser tabs are hidden and cleans up timers/AbortControllers on unmount
- [ ] Overlapping requests are prevented and consecutive errors trigger exponential backoff with jitter

<!-- target: backend -->
## Realtime Strategy: Controlled HTTP Polling (Backend)

1. **Lightweight Polled Endpoints & Conditional Caching:**
   - Keep polled status endpoints lightweight (indexed lookups or cached reads, zero heavy aggregations per tick) and support `ETag` / `If-None-Match` (`304 Not Modified`) or `?since=` cursors to minimize bandwidth and DB load.
   - Apply dedicated rate limits and return explicit polling hint headers or fields when backoff is needed under load.

<!-- checklist -->
- [ ] Polled endpoints avoid heavy queries and support lightweight `ETag`/`304` or `?since=` incremental checks
- [ ] Polled routes enforce explicit rate limits so misbehaving clients cannot overload the database
