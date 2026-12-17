---
id: security/abuse-defense/rate-limit-standard
domain: security
group: abuse-defense
title: Standard Rate Limiting
description: IP and user rate limits on sensitive endpoints.
order: 40
disciplines: [shared]
min_level: L3
---

## Rate Limiting Policy

Apply sliding-window rate limits to authentication and write endpoints.

<!-- checklist -->
- Verify 429 Too Many Requests responses include Retry-After headers
