---
id: bridges/realtime/websocket
domain: bridge
group: realtime
title: WebSocket (Bidirectional Realtime)
description: Full-duplex realtime messaging with authenticated handshake, heartbeat timeouts, schema-validated frames, and Redis pub/sub scaling
order: 43
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - bridges/realtime/none
---

<!-- target: frontend -->
## Realtime Strategy: WebSocket (Frontend)

1. **Managed Reconnection, Heartbeat & Typed Messages:**
   - Encapsulate WebSocket connections in a dedicated manager (never open raw `new WebSocket(...)` inside render functions) implementing exponential backoff with jitter, ping/pong liveness detection, and clean teardown on unmount/logout.
   - Validate all incoming WebSocket JSON frames against typed schemas before mutating UI state, and resync authoritative state via HTTP after reconnect so missed events never leave stale UI.

<!-- checklist -->
- [ ] WebSocket lifecycle is managed outside components with jittered reconnect backoff, liveness checks, and logout teardown
- [ ] Incoming WebSocket messages are schema-validated and reconnect triggers authoritative state resync

<!-- target: backend -->
## Realtime Strategy: WebSocket (Backend)

1. **Authenticated Handshake, Origin Guard & Per-Message Authorization:**
   - Authenticate sessions during the HTTP upgrade handshake (same-origin `HttpOnly` cookie or short-lived single-use ticket; **never** pass long-lived bearer JWTs in query strings that leak into access logs) and strictly verify the `Origin` header to prevent Cross-Site WebSocket Hijacking (CSWSH).
   - Enforce maximum frame size, per-connection message rate limits, ping/pong read deadlines, and per-room/channel authorization checks on every subscribe and publish action.
   - Validate every inbound message payload against a strict schema before processing.

<!-- checklist -->
- [ ] Upgrade handshake verifies `Origin` and authenticates without leaking long-lived tokens in URL query strings
- [ ] Connections enforce max frame size, rate limits, heartbeat deadlines, schema validation, and per-room authorization

<!-- target: ops -->
## WebSocket Proxy & Horizontal Scaling (Ops)

1. **Upgrade Headers & Cross-Node Pub/Sub Adapter:**
   - Configure reverse proxy/Load Balancer to forward `Upgrade` and `Connection: upgrade` headers with appropriate idle timeouts and graceful connection draining during deploys.
   - When running multiple backend instances (`multi-instance-load-balanced`), coordinate room fan-out via Redis/Valkey Pub/Sub (or NATS) rather than local in-memory connection registries.

<!-- checklist -->
- [ ] Reverse proxy/LB passes WebSocket upgrade headers with safe idle timeouts and graceful deploy draining
- [ ] Multi-instance WebSocket servers use Redis/Valkey Pub/Sub (or shared broker) for cross-node room broadcast
