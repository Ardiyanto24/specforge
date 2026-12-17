---
id: backend/testing/strict
domain: backend
group: testing
title: Backend Testing - Strict (L4)
description: Enterprise L4 verification adding Testcontainers ephemeral infra, concurrency/race stress tests, tenant-isolation proofs, and automated load/chaos benchmarks
order: 72
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - backend/testing/light
  - backend/testing/standard
---

## Backend Testing Discipline: Strict (L4)

Apply rigorous verification suited to regulated, high-concurrency, or multi-tenant platforms where subtle race conditions or isolation flaws cause severe business impact:

1. **Testcontainers & Full-Fidelity Integration:**
   - Provision pinned versions of PostgreSQL, Redis, and message brokers via **Testcontainers** (or dedicated ephemeral CI services) running the exact production migration chain from scratch before every test suite.
2. **Concurrency, Race-Condition & Idempotency Tests:**
   - Write parallel stress tests firing simultaneous identical requests against money/inventory mutations, idempotency keys, webhook handlers, and cron locks to prove zero double-spends, zero race panics (e.g. `go test -race`), and deterministic conflict resolution.
3. **Mandatory Tenant-Isolation & Security Regression Suite:**
   - For multi-tenant systems, maintain automated cross-tenant negative tests proving Tenant A cannot read, mutate, export, or infer Tenant B records via API endpoints, background jobs, search indexes, or cache keys.
4. **Load & Degradation Benchmarks:**
   - Run repeatable load tests (k6 / Vegeta / Locust) against staging prior to major releases, verifying p95/p99 latency SLOs, DB connection pool ceilings, and graceful degradation under dependency timeouts.

<!-- checklist -->
- [ ] Integration suites run migrations from scratch against pinned Testcontainers or ephemeral production-parity services
- [ ] Concurrent race tests (including `-race` where supported) verify idempotency, locking, and zero double-mutations on critical flows
- [ ] Automated negative security tests prove cross-tenant and cross-role isolation across APIs, jobs, and caches
- [ ] Staging load benchmarks validate p95/p99 latency SLOs and pool ceilings before major releases
