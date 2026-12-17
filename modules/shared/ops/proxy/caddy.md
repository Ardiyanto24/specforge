---
id: ops/proxy/caddy
domain: ops
group: proxy
title: Caddy Reverse Proxy (Auto-HTTPS)
description: Self-hosted reverse proxy powered by Caddy with automatic Let's Encrypt TLS, security headers, trusted-proxy forwarding, and read-only mounted Caddyfile
order: 30
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - ops/proxy/nginx
  - ops/proxy/none
---

## Reverse Proxy: Caddy (Auto-HTTPS)

Use Caddy as the edge TLS terminator and reverse proxy on VPS deployments for zero-friction HTTPS automation:

1. **Read-Only Configuration & Automatic TLS:**
   - Store configuration in `ops/proxy/Caddyfile` and mount it read-only (`:ro`) into the Caddy container alongside persistent named volumes for `caddy_data` (certificates) and `caddy_config`.
   - Let Caddy provision and auto-renew TLS certificates on ports `80`/`443`, enforce canonical `www`/apex redirects, remove the internal `Server` header, and attach baseline transport security headers (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).
2. **Private Upstream Routing & Header Integrity:**
   - Route requests solely to private internal upstream containers (`reverse_proxy frontend:3000`, `handle /api/* { reverse_proxy api:8080 }`), exposing host ports `80`/`443` **only** on the Caddy service in `docker-compose.prod.yml`.
   - Configure upstream applications to trust `X-Forwarded-For` and `X-Forwarded-Proto` exclusively from the Caddy container's private subnet and preserve `X-Request-Id` end-to-end.

<!-- checklist -->
- [ ] `ops/proxy/Caddyfile` is mounted read-only with persistent certificate storage, automatic HTTPS, canonical host redirects, and security headers
- [ ] Only Caddy binds public host ports `80`/`443`, and upstream services trust forwarded headers strictly from Caddy's internal network
