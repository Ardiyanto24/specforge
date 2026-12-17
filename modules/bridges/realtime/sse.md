---
id: bridges/realtime/sse
domain: bridge
group: realtime
title: Server-Sent Events (SSE)
description: Unidirectional server-to-client HTTP streaming for live notifications, job progress, and AI token streams with reconnect and Last-Event-ID support
order: 42
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - bridges/realtime/none
---

<!-- target: frontend -->
## Realtime Strategy: Server-Sent Events (Frontend)

1. **Resilient SSE Client & Reconnection:**
   - Manage SSE subscriptions in a single lifecycle-safe hook/service that closes the stream cleanly on unmount/logout and handles reconnect with bounded backoff rather than tight retry loops.
   - Render connection degradation gracefully (e.g. "Reconnecting...") and deduplicate or resync state via `Last-Event-ID` or a fallback query invalidation upon reconnect.

<!-- checklist -->
- [ ] SSE connections close cleanly on unmount/logout and use bounded reconnection backoff
- [ ] Client handles reconnect resync (`Last-Event-ID` or query refetch) and surfaces degraded stream states cleanly

<!-- target: backend -->
## Realtime Strategy: Server-Sent Events (Backend)

1. **Stream Headers, Heartbeats & Context Cancellation:**
   - Emit `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, and `X-Accel-Buffering: no`, and flush periodic heartbeat comments (`: ping\n\n` every 15-25s) to keep idle connections alive through proxies.
   - Authenticate and authorize every SSE subscription before upgrading/streaming, include monotonic `id:` fields for `Last-Event-ID` resume where needed, and terminate server goroutines/listeners immediately when the client disconnects (`req.Context().Done()` / `res.on("close")`).
   - Enforce per-user max concurrent SSE stream limits to prevent file-descriptor exhaustion.

<!-- checklist -->
- [ ] SSE responses set `text/event-stream`, `no-cache, no-transform`, `X-Accel-Buffering: no`, and send periodic heartbeats
- [ ] Stream handlers authenticate up front, enforce per-user stream limits, and clean up server resources immediately on client disconnect

<!-- target: ops -->
## SSE Proxy & Scaling Hygiene (Ops)

1. **Proxy Buffering & Read Timeouts:**
   - Disable response buffering on SSE route prefixes in Caddy/Nginx/Load Balancer and configure long upstream read timeouts so active streams are not severed every 60 seconds.
   - In multi-instance deployments, fan out events across app nodes via Redis Pub/Sub or a shared broker rather than in-process memory maps.

<!-- checklist -->
- [ ] Reverse proxy/LB disables response buffering and sets extended read timeouts on SSE endpoints
- [ ] Multi-instance deployments back SSE fan-out with a shared pub/sub broker (never single-process memory)
