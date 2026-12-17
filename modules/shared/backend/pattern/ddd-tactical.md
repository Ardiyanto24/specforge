---
id: backend/pattern/ddd-tactical
domain: backend
group: pattern
title: Tactical Domain-Driven Design (DDD)
description: Aggregates, Value Objects, Domain Events, and Repository boundaries protecting complex enterprise invariants in bounded contexts
order: 43
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - backend/pattern/three-layer
  - backend/pattern/clean-architecture
  - backend/pattern/vertical-slice
---

## Internal Code Pattern: Tactical Domain-Driven Design (DDD)

Apply tactical DDD selectively to core domains with intricate business invariants, state machines, and ubiquitous language:

1. **Aggregates & Invariant Boundaries:**
   - Design small, cohesive **Aggregates** where one **Aggregate Root** guards all internal state transitions and invariants. External callers never mutate child entities directly without going through the root.
   - Persist and load one Aggregate per database transaction using optimistic concurrency (`version` column check) or explicit row locking to prevent lost updates.
   - Reference other Aggregates strictly by typed ID (never by lazy-loaded object graphs across Aggregate boundaries).
2. **Value Objects, Domain Events & Anti-Corruption Layers:**
   - Model key domain concepts (`Money`, `EmailAddress`, `TenantId`, `DateRange`) as immutable **Value Objects** that validate themselves on construction so invalid states cannot exist in memory.
   - Emit explicit **Domain Events** (`OrderConfirmed`, `InvoiceSettled`) via the Transactional Outbox to coordinate side effects across Aggregates or bounded contexts without tight coupling.
   - Wrap legacy or third-party integrations behind an **Anti-Corruption Layer (ACL)** so external schemas never pollute domain terminology.
3. **Selective Application:**
   - Do not force full Aggregate ceremony onto simple CRUD admin tables or read-only reporting views; use lightweight query projections for read paths.

<!-- checklist -->
- [ ] Core domain invariants are guarded exclusively through Aggregate Roots with one Aggregate updated per transaction and optimistic concurrency control
- [ ] Value Objects enforce immutability and self-validation on construction, and cross-Aggregate references use typed IDs only
- [ ] Cross-context side effects publish Domain Events via transactional outbox, and external APIs pass through an Anti-Corruption Layer
- [ ] Read-only views bypass heavy Aggregate hydration in favor of lightweight projections
