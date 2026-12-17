---
id: ops/deploy-strategy/canary-feature-flags
domain: ops
group: deploy-strategy
title: Progressive Canary Rollout & Feature Flags
description: Weighted progressive traffic shifting (1% -> 10% -> 50% -> 100%) gated by automated SLO/error-rate analysis and runtime feature-flag kill switches
order: 52
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - ops/deploy-strategy/rolling-standard
  - ops/deploy-strategy/zero-downtime-blue-green
---

## Deploy Strategy: Progressive Canary & Feature Flags

Bound the blast radius of every production release on high-scale platforms by combining progressive traffic shifting with decoupled runtime feature flags:

1. **Automated Metric-Gated Canary Stages:**
   - Shift live traffic progressively onto the canary version (e.g. `1% -> 10% -> 50% -> 100%`) with mandatory soak intervals at each step.
   - Gate stage promotion automatically against real-time telemetry comparing canary vs baseline: `5xx` error rate, `p95`/`p99` latency, and critical business transaction success rate. Trigger automatic instant rollback to `0%` canary if any threshold breaches.
2. **Decoupled Deployment vs Feature Release (Feature Flags):**
   - Wrap high-risk behavioral changes behind runtime feature flags (supporting percentage rollouts, tenant allowlists, and instant kill switches) so a broken feature can be disabled in seconds without redeploying binaries.
   - Enforce flag lifecycle hygiene: assign an owner and expiration date to every release flag and remove obsolete flag branches cleanly once rolled out to `100%` to prevent dead-code debt.

<!-- checklist -->
- [ ] Production releases shift traffic progressively (`1% -> 10% -> 50% -> 100%`) with automated telemetry gates and automatic abort/rollback on regression
- [ ] High-risk features ship behind runtime feature flags with tenant targeting and instant kill switches decoupled from binary deploys
- [ ] Temporary release flags have tracked owners and cleanup deadlines once fully rolled out
