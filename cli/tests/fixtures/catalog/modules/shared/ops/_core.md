---
id: ops/_core
domain: ops
group: core
title: Infrastructure & Operations Core
description: Baseline environment parity, secret hygiene, and deployment rollback discipline.
order: 0
disciplines: [shared]
min_level: L2
---

## Environment Hygiene & Reproducible Builds

Pin runtime versions, keep secrets out of git, and document `.env.example`.

<!-- level: L3+ -->
## Multi-Environment Promotion & Rollback Readiness

Separate dev, staging, and production environments with rehearsed rollback procedures.
<!-- /level -->

<!-- checklist -->
- Maintain an up-to-date `.env.example` with zero real secrets
<!-- level: L3+ -->
- Verify staging parity and rollback procedure before production deploy
<!-- /level -->
