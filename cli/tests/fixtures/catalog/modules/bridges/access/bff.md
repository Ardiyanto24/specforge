---
id: bridges/access/bff
domain: bridge
group: access
title: Backend for Frontend (BFF)
description: Route browser traffic through Next.js server handlers.
order: 15
disciplines: [web]
min_level: L2
requires: [fe:nextjs]
---

<!-- target: frontend -->
## BFF Route Proxy

Proxy authenticated API calls through server route handlers to keep tokens off the client.

<!-- checklist -->
- Never expose backend internal tokens to browser bundles

<!-- target: backend -->
## Internal BFF Trust Boundary

Accept internal calls from BFF over private network with explicit request IDs.

<!-- checklist -->
- Propagate X-Request-Id from BFF into structured backend logs
