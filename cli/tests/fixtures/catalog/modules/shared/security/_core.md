---
id: security/_core
domain: security
group: core
title: Security Core Rules
description: Universal OWASP baseline and fail-closed defaults.
order: 0
disciplines: [shared]
min_level: L3
---

## Fail-Closed Auth & Zero Error Leakage

Deny access by default (`401`/`403`) and never expose raw stack traces.

<!-- checklist -->
- Confirm every protected endpoint enforces fail-closed authorization
