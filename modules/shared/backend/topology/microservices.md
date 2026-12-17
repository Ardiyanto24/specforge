---
id: backend/topology/microservices
domain: backend
group: topology
title: Microservices
description: Independently deployable domain services with database-per-service ownership, versioned RPC/HTTP contracts, and failure isolation
order: 32
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - backend/topology/monolith-layered
  - backend/topology/modular-monolith
  - backend/topology/serverless-functions
  - ops/topology/single-node-colocated
---

## Backend Topology: Microservices

Decompose the backend into independently deployable services only along well-understood business and scaling boundaries documented in `docs/adr/`:

1. **Database-Per-Service Ownership:**
   - Every service owns its private database or isolated schema/role. **Never** integrate two services by sharing mutable tables directly; exchange state only via versioned APIs or asynchronous events.
   - Replace distributed two-phase commits with Sagas, compensating actions, and the Transactional Outbox pattern with idempotent consumers.
2. **Contract Compatibility & Independent Deployability:**
   - Every inter-service contract (OpenAPI, Protobuf/gRPC, AsyncAPI event schema) must remain backward-compatible across rolling deploys (expand before contract) and be verified by automated contract tests in CI.
   - Services must deploy and roll back independently without synchronized lock-step releases.
3. **Fault Isolation & Observability:**
   - Apply explicit per-call deadlines, bounded retries with jitter, bulkheads, and circuit breakers on every synchronous service-to-service hop.
   - Propagate W3C Trace Context (`traceparent`), `X-Request-Id`, and authenticated principal identity across every internal call.

<!-- checklist -->
- [ ] Every microservice owns private persistence with zero direct cross-service table sharing
- [ ] Inter-service contracts enforce backward compatibility across rolling deployments with automated contract checks
- [ ] Synchronous inter-service calls apply timeouts, jittered retries, circuit breakers, and W3C Trace Context propagation
- [ ] Service boundaries and ownership splits are recorded in `docs/adr/`
