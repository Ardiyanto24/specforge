---
id: observability/discipline/web
domain: observability
group: discipline
title: Web Observability Delta
description: Web-specific RUM, request ID propagation, and frontend error boundaries.
order: 5
disciplines: [web]
discipline_delta: web
min_level: L2
---

## Web Request Correlation & RUM

Propagate `X-Request-Id` from edge proxy through frontend and backend responses.

<!-- checklist -->
- Verify frontend error boundaries forward errors with sanitized context
