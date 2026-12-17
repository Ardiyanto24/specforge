---
id: frontend/framework/nextjs
domain: frontend
group: framework
title: Next.js (App Router)
description: React full-stack framework supporting SSG, SSR, ISR, and BFF.
order: 10
disciplines: [web]
min_level: L1
provides: [fe:nextjs, fe:ssr-capable]
conflicts: [frontend/framework/react-vite]
---

## Next.js App Router Conventions

Prefer Server Components by default and keep client boundaries explicit.

<!-- checklist -->
- Mark interactive leaf components with `"use client"`
