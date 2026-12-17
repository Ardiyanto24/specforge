---
id: frontend/rendering/ssr
domain: frontend
group: rendering
title: Server-Side Rendering (SSR)
description: Render dynamic HTML per request.
order: 21
disciplines: [web]
min_level: L2
requires: [fe:ssr-capable]
conflicts: [frontend/rendering/ssg]
---

## Server Rendering Rules

Set explicit Cache-Control headers on dynamic server routes.

<!-- checklist -->
- Verify SSR routes never leak private user data into shared caches
