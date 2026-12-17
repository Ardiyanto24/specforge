---
id: backend/framework/go-echo
domain: backend
group: framework
title: Go + Echo
description: Go HTTP API built with Echo.
order: 10
disciplines: [shared]
min_level: L2
provides: [lang:go]
---

## Go + Echo Handler Rules

Keep handlers thin and pass `context.Context` into every downstream call.

<!-- checklist -->
- Propagate request context to repositories
