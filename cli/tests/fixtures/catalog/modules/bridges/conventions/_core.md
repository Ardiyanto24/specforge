---
id: bridges/conventions/_core
domain: bridge
group: core
title: Shared Bridge Conventions Core
description: RFC 9457 problem details and pagination contracts shared across boundaries.
order: 5
disciplines: [shared]
min_level: L1
---

<!-- target: frontend -->
## API Error Handling Contract

Parse structured error payloads without displaying raw server messages.

<!-- checklist -->
- Handle structured API errors gracefully in UI states

<!-- target: backend -->
## RFC 9457 Problem Details Contract

Return `application/problem+json` for all 4xx and 5xx API errors.

<!-- checklist -->
- Return RFC 9457 error responses with stable error codes
