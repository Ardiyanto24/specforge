---
id: bridges/access/api-gateway
domain: bridge
group: access
title: Dedicated API Gateway
description: Centralized edge/API gateway handling routing, authentication offload, rate limiting, WAF, and versioned upstream federation at L4 scale
order: 24
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - bridges/access/direct-api
  - bridges/access/bff
  - bridges/access/reverse-proxy
  - bridges/access/baas-direct
---

<!-- target: frontend -->
## Network Access Path: API Gateway (Frontend)

1. **Gateway Endpoint & Versioned Contract Consumption:**
   - Route all client requests through the centralized API Gateway host using documented versioned paths (`/api/v1/...`) and preserve correlation headers (`X-Request-Id` / W3C `traceparent`) for end-to-end tracing.
   - Handle gateway-originated `429 Too Many Requests` (`Retry-After`) and `503 Service Unavailable` responses gracefully with backoff and user-facing degraded states.

<!-- checklist -->
- [ ] Frontend targets the centralized gateway with versioned paths and propagates trace/request correlation headers
- [ ] API client handles gateway `429` (`Retry-After`) and `503` responses gracefully

<!-- target: backend -->
## Network Access Path: API Gateway (Backend)

1. **Defense-in-Depth Beyond Gateway Offload:**
   - Never rely exclusively on gateway JWT validation without authenticating the gateway-to-service hop (mTLS or signed internal identity header) and verifying fine-grained resource/tenant authorization inside the domain service.
   - Propagate incoming W3C `traceparent` and `X-Request-Id` headers across all downstream service calls and publish clear readiness probes (`/readyz`) for gateway upstream healthchecks.

<!-- checklist -->
- [ ] Downstream services authenticate gateway hops (mTLS or signed identity claims) and enforce fine-grained domain/tenant authorization
- [ ] Services propagate `traceparent`/`X-Request-Id` and expose reliable `/readyz` healthchecks for gateway routing

<!-- target: ops -->
## API Gateway Infrastructure & Routing (Ops)

1. **Declarative Gateway Configuration & Zero Single Point of Failure:**
   - Manage gateway routes, rate-limit tiers, upstream timeouts, and circuit-breaker policies declaratively in version-controlled config (Kong, Envoy, Traefik, or Cloud API Gateway) with zero manual production console drift.
   - Deploy the gateway redundantly across availability zones/nodes with private-only upstream connectivity to internal services.

<!-- checklist -->
- [ ] Gateway routes, timeouts, and rate-limit policies are declarative and version-controlled in Git
- [ ] Gateway runs redundantly while internal backend upstreams remain strictly unreachable from the public internet

<!-- target: security -->
## API Gateway Security Policy (Security)

1. **Edge Policy Enforcement & Header Sanitization:**
   - Strip untrusted client-supplied internal identity headers (`X-User-Id`, `X-Tenant-Id`, `X-Roles`) at the gateway ingress before injecting verified claims so external callers cannot spoof internal identity.
   - Enforce per-route rate limits, payload size caps, WAF rules, and TLS 1.2+ with HSTS at the gateway boundary.

<!-- checklist -->
- [ ] Gateway strips untrusted client-supplied internal identity headers at ingress before setting verified claims
- [ ] Per-route rate limits, payload caps, WAF, and TLS 1.2+ policies are enforced at the gateway edge
