---
id: ops/topology/multi-instance-load-balanced
domain: ops
group: topology
title: Multi-Instance Load-Balanced Cluster
description: Horizontally scaled >=2 stateless application instances behind a Load Balancer enforcing /readyz health checks, Redis shared state, distributed cron locks, and object storage for uploads
order: 22
disciplines:
  - shared
min_level: L3
max_level: L4
provides:
  - infra:multi-instance
conflicts:
  - ops/topology/single-node-colocated
  - ops/topology/multi-node-separated
  - ops/topology/paas-serverless-managed
  - ops/topology/kubernetes-orchestrated
  - database/engine/sqlite-local
  - database/cache/in-memory-local
---

## Infrastructure Topology: Multi-Instance Load-Balanced (`>= 2` App Instances)

Run two or more horizontally scaled application instances behind a Load Balancer (Cloud LB, HAProxy, Nginx, or Caddy) with zero shared local state:

1. **Strict Stateless Application Mandate:**
   - Application instances must be **100% stateless** and disposable: **never** store user sessions, uploaded files, CSRF tokens, rate-limit counters, or WebSocket room state exclusively on local instance memory or local container disk.
   - Persist user file uploads exclusively to shared **S3-compatible Object Storage (`s3-compatible-cdn`)**, and coordinate sessions, distributed rate-limiting, and WebSocket/SSE pub-sub fan-out through **Redis/Valkey (`redis-valkey-cache`)** (never sticky-session hacks as a substitute for stateless design).
2. **Load Balancer `/readyz` Probing & Graceful Draining:**
   - Configure the Load Balancer to route traffic strictly to instances passing `/readyz` (verifying DB/cache connectivity), removing failing instances automatically within bounded health-check intervals.
   - On deploy or scale-down, mark `/readyz` unhealthy (or deregister from LB) first, wait for LB drain propagation, finish in-flight requests on `SIGTERM`, and then terminate the old instance so zero requests drop mid-flight.
   - Configure `trusted_proxies` cleanly on backend instances to accept `X-Forwarded-For` / `X-Forwarded-Proto` exclusively from the Load Balancer subnet.
3. **Distributed Cron & Worker Safety:**
   - Prevent duplicate scheduled job execution across replicas: run cron tasks either on one dedicated singleton scheduler or acquire an explicit distributed lock (PostgreSQL advisory lock or Redis lock with TTL + fencing) before every scheduled run.

<!-- checklist -->
- [ ] All backend instances are strictly stateless: uploads use S3-compatible object storage and distributed sessions, rate limits, and WebSocket fan-out use Redis/Valkey
- [ ] Load Balancer probes `/readyz`, deregisters unhealthy/draining nodes cleanly on `SIGTERM`, and apps trust forwarded headers strictly from the LB subnet
- [ ] Scheduled cron jobs enforce distributed locks or a dedicated singleton scheduler to prevent duplicate multi-instance execution
