---
id: ops/discipline/web
domain: ops
group: discipline
title: Web Ops Delta
description: Web TLS termination, static asset caching headers, and zero-downtime web reload.
order: 5
disciplines: [web]
discipline_delta: web
min_level: L2
---

## Web TLS & Cache Headers

Terminate HTTPS at the reverse proxy and set immutable cache headers on hashed static assets.

<!-- checklist -->
- Confirm hashed web assets serve immutable Cache-Control headers
