---
id: observability/uptime/multi-step-synthetic
domain: observability
group: uptime
title: Multi-Step Synthetic User Journey Probes
description: Scheduled headless browser and multi-step API synthetic checks verifying login, search, checkout/core flows, and TLS/DNS across regions with dedicated test accounts
order: 41
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - observability/uptime/basic-health-ping
---

## Uptime & Probes: Multi-Step Synthetic Journeys

Validate end-to-end user journeys continuously, catching broken frontend builds, auth regressions, third-party outages, and database query failures that a simple `200 OK` ping misses:

1. **Critical Path Browser & API Journeys:**
   - Run scheduled Playwright/synthetic scripts (via Checkly, Datadog Synthetics, or self-hosted Playwright runners outside the main cluster) covering the top 2-4 business-critical flows documented in `OBSERVABILITY_SPEC.md` (for example: homepage render -> login -> key dashboard/catalog query -> test form/checkout dry-run).
   - Pair synthetic journeys with lightweight 1-minute HTTP health and TLS expiration probes for immediate availability detection.
2. **Isolated Synthetic Identities & Clean Telemetry Tagging:**
   - Execute synthetic checks using dedicated, least-privilege synthetic test accounts and synthetic headers/tags (`X-Synthetic-Check: true`) so synthetic traffic is excluded from business revenue analytics and triggers safe sandbox/cleanup paths.
   - Capture screenshots, console logs, and HAR traces automatically on synthetic failure to speed up root-cause triage.

<!-- checklist -->
- [ ] Multi-step synthetic checks verify critical end-to-end user journeys alongside basic availability and TLS expiry probes
- [ ] Synthetic checks use isolated test accounts, tag traffic cleanly out of revenue metrics, and capture failure artifacts (screenshots/traces)
