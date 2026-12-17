---
id: bridges/conventions/idempotency-key
domain: bridge
group: conventions
title: Idempotency Key Contract
description: Client-generated Idempotency-Key header for safe write retries.
order: 55
disciplines: [shared]
min_level: L3
---

<!-- target: frontend -->
## Client Idempotency Header

Send a stable `Idempotency-Key` header on checkout and payment retries.

<!-- checklist -->
- Attach unique Idempotency-Key on retryable write requests

<!-- target: backend -->
## Server Idempotency Store

Deduplicate write requests by `Idempotency-Key` within a transaction.

<!-- checklist -->
- Persist Idempotency-Key responses and return stored result on replay
