---
id: ops/deploy-strategy/rolling-standard
domain: ops
group: deploy-strategy
title: Standard Rolling Deployment
description: Ordered container/service rolling updates with pre-deploy backward-compatible DB migrations, health verification, and clean version-tag rollback
order: 50
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - ops/deploy-strategy/zero-downtime-blue-green
  - ops/deploy-strategy/canary-feature-flags
---

## Deploy Strategy: Standard Rolling Update

Deliver predictable, low-complexity deployments with clear pre-deploy checks and fast version rollback:

1. **Deterministic Rolling Sequence:**
   - Execute deployments strictly in order: **(1) verify fresh DB backup/snapshot -> (2) run backward-compatible DB migrations -> (3) pull explicit versioned image tag and restart/replace application instances sequentially -> (4) verify `/healthz` and `/readyz` plus error logs**.
   - Avoid mixing destructive schema drops (`DROP COLUMN` / `RENAME COLUMN`) in the same release as code changes so reverting the application image tag restores service cleanly without manual DB rollbacks.
2. **Post-Deploy Smoke Verification & Rollback Trigger:**
   - Run an automated post-deploy HTTP smoke test against critical endpoints immediately after rollout and revert to the previous version tag automatically (or via one documented command in `ops/scripts/`) if readiness fails or `5xx` rates spike.

<!-- checklist -->
- [ ] Rollouts execute backup verification -> backward-compatible DB migration -> explicit versioned image update -> `/readyz` smoke check
- [ ] Rollback to the prior immutable version tag is documented, tested, and safe against the deployed database schema
