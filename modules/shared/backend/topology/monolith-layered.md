---
id: backend/topology/monolith-layered
domain: backend
group: topology
title: Layered Monolith
description: Single deployable backend organized by technical layers (handler, service, repository) for fast L2-L3 delivery with low operational overhead
order: 30
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - backend/topology/modular-monolith
  - backend/topology/microservices
  - backend/topology/serverless-functions
---

## Backend Topology: Layered Monolith

Deploy the backend as one process organized by technical layer so small teams ship quickly without distributed-system complexity:

1. **Directory Structure & Strict Downward Dependency:**
   - Organize source into clean top-level layers (`handlers/` or `controllers/`, `services/`, `repositories/`, `models/` or `domain/`, `platform/`).
   - Enforce one-way dependencies: `handler -> service -> repository`. Never let repositories import handlers, and never execute raw SQL or ORM queries directly inside HTTP handlers.
2. **Preventing God-Service Drift:**
   - Split services and repositories by business noun (`order_service`, `user_service`, `billing_service`) rather than accumulating unrelated logic in one shared `service.go` or `app.service.ts`.
   - Keep cross-domain writes inside a single database transaction orchestrated at the service layer.

<!-- level: L3+ -->
3. **Evolution Path Toward Modular Monolith:**
   - Keep DTOs separate from persistence models and avoid circular imports between peer services so high-growth domains can later be extracted into isolated modules with minimal refactoring.
<!-- /level -->

<!-- checklist -->
- [ ] Code follows strict downward `handler -> service -> repository` dependency flow with zero DB queries in handlers
- [ ] Services and repositories are split cleanly by business noun with no circular imports between layers
<!-- level: L3+ -->
- [ ] Persistence models remain separate from external HTTP response DTOs to preserve clean module boundaries
<!-- /level -->
