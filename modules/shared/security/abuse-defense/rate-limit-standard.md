---
id: security/abuse-defense/rate-limit-standard
domain: security
group: abuse-defense
title: Standard Rate Limiting & Throttling
description: Tiered per-IP and per-account rate limiting on auth, write, and public read endpoints with standard 429 Retry-After headers and trusted proxy handling
order: 50
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Abuse Defense: Standard Rate Limiting & Throttling

Protect authentication flows, costly queries, and write endpoints against brute-force attacks, scraping, and accidental client retry storms:

1. **Tiered Rate-Limit Buckets:**
   - Define distinct rate-limit tiers matching `SECURITY_SPEC.md`:
     - **Strict Auth Tier:** login, signup, OTP/magic-link, password reset, MFA verification (keyed by **both** client IP and normalized account/email identifier to prevent distributed credential stuffing and targeted lockouts).
     - **Mutation / Expensive Tier:** search, report export, file upload signing, checkout, webhooks/callbacks.
     - **General API Tier:** authenticated reads and standard CRUD traffic keyed by authenticated `user_id` or `tenant_id` (falling back to client IP for anonymous routes).
2. **Deterministic `429` Contract & Distributed Store:**
   - Return HTTP `429 Too Many Requests` (`application/problem+json` at L3+) with `Retry-After` and standard `RateLimit-*` headers so well-behaved clients back off cleanly.
   - On single-instance deployments a bounded in-memory sliding-window/token-bucket store is acceptable; on multi-instance deployments (`multi-instance-load-balanced` or serverless), back rate-limit counters with **Redis/Valkey** or edge rate limiting so limits cannot be bypassed across replicas.
3. **Trusted Proxy IP Extraction:**
   - Extract client IP strictly from the rightmost untrusted hop configured in your trusted reverse-proxy list; never blindly trust spoofable `X-Forwarded-For` headers from arbitrary internet clients.

<!-- checklist -->
- [ ] Auth, expensive mutation, and general API routes enforce tiered rate limits keyed by both IP and account/user identifier where appropriate
- [ ] Throttled responses return `429 Too Many Requests` with `Retry-After` headers and extract client IPs only through configured trusted proxies
- [ ] Multi-instance deployments use a shared Redis/Valkey or edge store for rate-limit state rather than unshared per-process memory
