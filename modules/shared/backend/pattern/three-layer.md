---
id: backend/pattern/three-layer
domain: backend
group: pattern
title: Three-Layer Architecture
description: Pragmatic Handler -> Service -> Repository code organization keeping transport, business rules, and persistence cleanly separated
order: 40
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - backend/pattern/clean-architecture
  - backend/pattern/vertical-slice
  - backend/pattern/ddd-tactical
---

## Internal Code Pattern: Three-Layer Architecture

Organize every module or feature into three clear responsibilities with strict one-way dependencies:

1. **Layer Responsibilities:**
   - **Transport / Handler Layer:** Parse HTTP parameters and bodies, validate input schemas, extract authenticated actor context, call one service method, and serialize response DTOs. Never place business calculations or SQL queries here.
   - **Service Layer:** Own business rules, authorization ownership checks, state transitions, transaction boundaries, and orchestration across repositories or external clients. Return typed domain errors (never HTTP status codes).
   - **Repository Layer:** Own all database queries, row mapping, and translation of driver errors (`no rows`, unique constraint `23505`, FK violation `23503`) into domain errors. Never embed HTTP concerns or business workflow orchestration here.
2. **Pragmatic Boundary Rules:**
   - Avoid unnecessary pass-through boilerplate when a read query is trivial, while still keeping handlers free of raw SQL and keeping database driver errors translated before reaching the HTTP layer.
   - Define narrow repository interfaces at the consumer side when unit-testing complex service logic with fakes or stubs.

<!-- checklist -->
- [ ] HTTP handlers contain zero raw SQL/ORM calls and zero multi-step business orchestration
- [ ] Services enforce business rules, authorization checks, and transaction boundaries while returning transport-agnostic domain errors
- [ ] Repositories encapsulate all persistence queries and translate driver-specific errors into domain errors
