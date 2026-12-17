---
id: ops/deploy-strategy/zero-downtime-blue-green
domain: ops
group: deploy-strategy
title: Zero-Downtime Blue-Green Deployment
description: Parallel Green standby environment warmed and verified via /readyz before atomic Load Balancer traffic switchover, keeping Blue warm for instant cutback
order: 51
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - ops/deploy-strategy/rolling-standard
  - ops/deploy-strategy/canary-feature-flags
---

## Deploy Strategy: Zero-Downtime Blue-Green

Eliminate deployment downtime and enable sub-second rollbacks by running parallel Blue (active) and Green (candidate) slots behind the Load Balancer or reverse proxy:

1. **Expand-Compatible Migrations & Warm Green Verification:**
   - Apply strictly backward-compatible (expand-phase) database migrations first so both the active **Blue** release and the incoming **Green** release operate safely against the same schema simultaneously.
   - Boot the new **Green** instances, warm caches/connections, and run automated `/readyz` and synthetic smoke tests directly against the internal Green endpoint before routing any live user traffic.
2. **Atomic Traffic Cutover & Instant Warm Rollback:**
   - Switch Load Balancer / proxy upstream routing atomically from Blue to Green while allowing in-flight Blue connections to drain gracefully.
   - Keep the previous **Blue** slot warm (scaled and ready, without serving live traffic) for a defined soak window (for example `15-30 minutes`) so any elevated error rate or latency regression rolls back instantly by flipping LB routing back to Blue.

<!-- checklist -->
- [ ] Database migrations remain compatible with both Blue and Green releases simultaneously during cutover
- [ ] New Green instances pass `/readyz` and internal smoke verification before atomic Load Balancer traffic switchover
- [ ] Previous Blue slot stays warm during the soak window enabling instant cutback without rebuilding images
