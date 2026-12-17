---
id: backend/pattern/clean-architecture
domain: backend
group: pattern
title: Clean / Hexagonal Architecture
description: Ports-and-adapters internal architecture isolating pure domain entities and use cases from frameworks, databases, and external APIs
order: 41
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - backend/pattern/three-layer
  - backend/pattern/vertical-slice
  - backend/pattern/ddd-tactical
---

## Internal Code Pattern: Clean / Hexagonal Architecture

Protect core business rules from framework and infrastructure churn using explicit inward dependencies (Ports and Adapters):

1. **Inward Dependency Rule:**
   - **Domain Layer (`domain/`):** Pure entities, value objects, invariants, and domain errors with zero imports of HTTP frameworks, ORMs, SQL drivers, or cloud SDKs.
   - **Application / Use-Case Layer (`application/` or `usecase/`):** Orchestrates domain workflows and transaction boundaries using narrow outbound port interfaces (`OrderRepository`, `PaymentGateway`, `Clock`, `IdGenerator`).
   - **Adapters Layer (`adapters/inbound/http`, `adapters/outbound/postgres`):** Implements inbound HTTP/queue controllers and outbound DB/HTTP/cache adapters, translating between external DTOs/rows and domain types.
   - **Composition Root (`cmd/` or `bootstrap/`):** The single place where concrete adapters are wired into use cases via constructor dependency injection.
2. **Pragmatic Anti-Bloat Rule:**
   - Do not create gratuitous 1-to-1 copy structs across every layer when a read-only query DTO suffices; reserve strict domain entity mapping for state-changing invariants and external boundaries.

<!-- level: L4 -->
3. **Automated Architectural Fitness Checks (L4):**
   - Enforce inward dependency rules automatically in CI (import lint rules or package/crate boundaries) so adapters can never leak into `domain/`.
<!-- /level -->

<!-- checklist -->
- [ ] `domain/` packages contain zero imports of HTTP frameworks, database drivers, ORMs, or third-party SDKs
- [ ] Use cases depend exclusively on narrow port interfaces wired at the single composition root
- [ ] Inbound and outbound adapters translate all external DTOs and driver errors at the boundary
<!-- level: L4 -->
- [ ] CI enforces inward architectural dependency rules automatically
<!-- /level -->
