---
id: frontend/framework/react-vite
domain: frontend
group: framework
title: React + Vite (SPA)
description: Client-side React SPA bundled with Vite.
order: 11
disciplines: [web]
min_level: L1
provides: [fe:react-vite]
conflicts: [frontend/framework/nextjs, frontend/rendering/ssr, bridges/access/bff]
---

## React + Vite SPA Conventions

Keep route chunks code-split and avoid server-only imports.

<!-- checklist -->
- Split heavy routes with React.lazy
