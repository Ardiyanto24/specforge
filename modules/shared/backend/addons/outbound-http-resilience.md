---
id: backend/addons/outbound-http-resilience
domain: backend
group: addons
title: Outbound HTTP Client Resilience
description: Hardened third-party HTTP client discipline with explicit timeouts, bounded retries, circuit breakers, and SSRF protection
order: 62
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Backend Add-on: Outbound HTTP Client Resilience

Protect backend availability and security whenever calling external partner APIs, webhooks, or third-party services:

1. **Shared Pooled Client & Strict Timeouts:**
   - **Never** use default unbounded HTTP clients (`http.DefaultClient` in Go, timeout-less `fetch`/`axios`/`httpx`). Reuse a pooled client configured with explicit dial, TLS handshake, response-header, and overall request timeouts derived from the parent request context.
   - Cap outbound response body reads (`io.LimitReader` / max bytes) so a misbehaving upstream cannot exhaust server memory.
2. **Safe Retries & Circuit Breaking:**
   - Retry **only** idempotent requests (`GET`, `HEAD`, `PUT`, or `POST` carrying an explicit `Idempotency-Key`) on transient network failures, `429`, or `502`/`503`/`504`, using exponential backoff with jitter and honoring `Retry-After`.
   - Wrap unstable external dependencies with a circuit breaker and bulkhead concurrency cap so a slow partner cannot exhaust backend worker threads or DB connections.
3. **SSRF Defense for User-Supplied URLs:**
   - Whenever outbound requests target user-configured URLs (e.g. custom webhook targets or link previews), allow only `https://`, resolve DNS explicitly, and block loopback (`127.0.0.0/8`, `::1`), RFC 1918 private ranges, link-local cloud metadata (`169.254.169.254`), and unvalidated HTTP redirects.

<!-- checklist -->
- [ ] All outbound HTTP calls use pooled clients with explicit connect/request timeouts, context cancellation, and bounded response body reads
- [ ] Retries apply exponential backoff with jitter only on idempotent operations and transient failures, backed by circuit-breaker protection
- [ ] Any user-supplied outbound URL enforces HTTPS allowlisting and blocks private, loopback, and cloud-metadata IP ranges (SSRF defense)
