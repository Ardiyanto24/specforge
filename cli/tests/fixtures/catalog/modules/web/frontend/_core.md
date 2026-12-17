---
id: frontend/_core
domain: frontend
group: core
title: Frontend Core Rules
description: Universal frontend execution rules with progressive L1-L4 depth.
order: 0
disciplines: [web]
min_level: L1
max_level: L4
---

## Semantic HTML & Core Accessibility

Always use semantic landmarks and accessible labels.

<!-- level: L2+ -->
## Dynamic State & Form Boundaries

Validate user input with schemas before submitting mutations.
<!-- /level -->

<!-- level: L3+ -->
## URL State & Production Hardening

Keep filter and pagination state in URL searchParams.
<!-- /level -->

<!-- level: L4 -->
## Enterprise Frontend Governance

Enforce strict design-system tokens and automated a11y gates.
<!-- /level -->

<!-- checklist -->
- Verify semantic headings and keyboard navigation
<!-- level: L2+ -->
- Validate all form payloads with schema validation
<!-- /level -->
<!-- level: L3+ -->
- Persist list filters in URL searchParams
<!-- /level -->
<!-- level: L4 -->
- Pass WCAG AA automated CI audit
<!-- /level -->
