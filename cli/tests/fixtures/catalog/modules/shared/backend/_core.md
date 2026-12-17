---
id: backend/_core
domain: backend
group: core
title: Backend Core Rules
description: Shared backend rules across disciplines.
order: 0
disciplines: [shared]
min_level: L2
---

## Backend Input Validation & Boundaries

Validate all incoming payloads at the transport boundary.

<!-- level: L3+ -->
## Production Shutdown & Error Isolation

Implement graceful shutdown and never leak stack traces.
<!-- /level -->

<!-- checklist -->
- Validate request bodies and query parameters at the handler boundary
<!-- level: L3+ -->
- Verify graceful shutdown drains in-flight requests
<!-- /level -->
