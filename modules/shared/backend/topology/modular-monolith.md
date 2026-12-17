---
id: backend/topology/modular-monolith
domain: backend
group: topology
title: Modular Monolith
description: Single deployable backend partitioned into strict domain-bounded modules with explicit public contracts and private persistence ownership
order: 31
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - backend/topology/monolith-layered
  - backend/topology/microservices
  - backend/topology/serverless-functions
---

## Backend Topology: Modular Monolith

Deploy a single binary or process internally partitioned into self-contained business modules (`internal/modules/<domain>/` or `src/modules/<domain>/`) that enforce service-grade boundaries without network hops:

1. **Strict Module Encapsulation:**
   - Each business module owns its own handlers, services, domain types, and persistence queries/repositories.
   - **Red line:** Module A must **never** import Module B's internal repository, ORM model, or query package directly, nor execute cross-module SQL `JOIN`s against tables owned by another module.
   - Cross-module reads and commands go exclusively through an explicit public module interface/facade or an internal domain event bus.
2. **Shared Kernel Discipline:**
   - Place only truly cross-cutting infrastructure in `platform/` or `shared/` (logger, config, HTTP server helpers, auth middleware, ID/money primitives). Never dump domain business logic into `shared/`.
   - Keep dependency graphs strictly acyclic across modules; verify module boundary rules automatically in CI (e.g., Go `internal/` visibility, ESLint `no-restricted-imports`, `import-linter`, or Rust crate/module visibility).

<!-- level: L4 -->
3. **Extraction Readiness & Transactional Outbox (L4):**
   - For high-scale modules that may be extracted into independent services later, communicate state transitions through an explicit in-process or transactional outbox event contract and document cross-module APIs in `docs/adr/`.
<!-- /level -->

<!-- checklist -->
- [ ] Each business module encapsulates its own handlers, services, and persistence layer with zero cross-module internal repository imports
- [ ] Cross-module interactions pass only through explicit public module interfaces or domain events, with no circular module dependencies
- [ ] Automated lint or visibility rules enforce module boundaries in CI
<!-- level: L4 -->
- [ ] High-growth domain module contracts and extraction boundaries are documented in `docs/adr/`
<!-- /level -->
