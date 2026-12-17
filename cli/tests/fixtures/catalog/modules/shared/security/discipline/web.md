---
id: security/discipline/web
domain: security
group: discipline
discipline_delta: web
title: Web Security Delta
description: Browser-specific CSP, CSRF, and cookie hardening rules.
order: 5
disciplines: [web]
min_level: L3
---

## Browser Security Headers & Cookies

Set strict CSP, `HttpOnly`, `Secure`, and `SameSite` flags on auth cookies.

<!-- checklist -->
- Confirm CSP and HttpOnly/SameSite cookie flags are enforced
