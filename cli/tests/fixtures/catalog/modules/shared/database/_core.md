---
id: database/_core
domain: database
group: core
title: Database Core Rules
description: Relational integrity and migration hygiene.
order: 0
disciplines: [shared]
min_level: L2
---

## Schema Integrity & Money Precision

Use integer minor units or fixed numeric columns for monetary values.

<!-- checklist -->
- Never store monetary amounts in floating-point columns
