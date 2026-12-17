---
id: database/access/go-sqlc
domain: database
group: access
title: Go sqlc
description: Type-safe Go code generation from SQL queries.
order: 20
disciplines: [shared]
min_level: L2
requires: [lang:go, db:sql]
---

## sqlc Query Rules

Keep SQL files explicit without `SELECT *`.

<!-- checklist -->
- Regenerate sqlc output and verify zero git diff
