---
id: ops/proxy/nginx
domain: ops
group: proxy
title: Nginx Reverse Proxy & Load Balancer
description: High-performance Nginx reverse proxy and L7 load balancer with TLS 1.2/1.3 hardening, upstream health/keepalive tuning, WebSocket/SSE upgrades, and rate-limit zones
order: 31
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - ops/proxy/caddy
  - ops/proxy/none
---

## Reverse Proxy / Load Balancer: Nginx

Use Nginx when you need fine-grained L7 proxy tuning, upstream connection pooling, custom caching, or multi-instance load balancing:

1. **TLS Hardening & Safe Proxy Defaults:**
   - Version all configuration under `ops/proxy/nginx/` mounted read-only (`:ro`), enable `server_tokens off`, enforce TLS 1.2/1.3 with modern cipher suites and automated Certbot/ACME renewal, and set explicit `client_max_body_size` matching `SECURITY_SPEC.md`.
   - Set explicit proxy headers (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Request-Id`) and configure upstream `keepalive` pools with explicit `proxy_connect_timeout`, `proxy_read_timeout`, and `proxy_send_timeout`.
2. **Realtime (WebSocket / SSE) & Upstream Isolation:**
   - For SSE endpoints, disable response buffering (`proxy_buffering off; proxy_cache off;`) and keep `proxy_http_version 1.1` with clear `Connection ""`. For WebSockets, explicitly forward `Upgrade` and `Connection "upgrade"` headers on dedicated route blocks.
   - Bind public ports `80`/`443` exclusively on Nginx and validate config syntax (`nginx -t`) before reloading (`nginx -s reload`) so bad edits never take the proxy offline.

<!-- checklist -->
- [ ] Versioned `ops/proxy/nginx/` configs run with `server_tokens off`, TLS 1.2/1.3 auto-renewal, bounded `client_max_body_size`, and explicit upstream timeouts
- [ ] Only Nginx exposes public `80`/`443`, SSE/WebSocket blocks configure buffering and upgrade headers cleanly, and reloads validate with `nginx -t` first
