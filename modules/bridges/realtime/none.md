---
id: bridges/realtime/none
domain: bridge
group: realtime
title: No Realtime (Request-Response Only)
description: Standard stateless HTTP request-response communication with explicit user/mutation refresh and zero persistent socket overhead
order: 40
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/realtime/polling
  - bridges/realtime/sse
  - bridges/realtime/websocket
---

<!-- target: frontend -->
## Realtime Policy: Request-Response Only (Frontend)

1. **No Speculative Sockets or Background Loops:**
   - Do not open WebSocket, SSE, or background `setInterval` polling loops when standard request-response satisfies the product specification.
   - Refresh affected views deterministically after mutations (cache invalidation or `router.refresh()`) and provide an explicit manual refresh control when operators inspect changing records.

<!-- checklist -->
- [ ] Frontend uses standard request-response and targeted post-mutation refresh with zero speculative socket or background polling loops
- [ ] Views displaying mutable operational data offer clean manual refresh without full page reloads

<!-- target: backend -->
## Realtime Policy: Request-Response Only (Backend)

1. **Stateless HTTP Handlers:**
   - Keep HTTP handlers strictly short-lived and stateless without holding open long-lived subscriber goroutines, event loops, or sticky-session connection tables in server memory.
   - Use standard short request timeouts and clean HTTP caching (`ETag` / `Cache-Control`) where applicable.

<!-- checklist -->
- [ ] Backend stays purely stateless request-response with bounded request timeouts and zero persistent connection state
- [ ] No unused WebSocket/SSE broker infrastructure or sticky-session coupling is introduced
