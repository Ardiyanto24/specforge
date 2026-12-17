---
id: ops/proxy/none
domain: ops
group: proxy
title: Platform-Managed Ingress (No Self-Hosted Proxy)
description: Ingress TLS termination, routing, and edge DDoS protection delegated directly to managed PaaS/Cloud Load Balancer without maintaining Caddy or Nginx configs
order: 32
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - ops/proxy/caddy
  - ops/proxy/nginx
---

## Reverse Proxy: Platform-Managed Ingress (`none`)

Delegate TLS termination, HTTP/2-3 delivery, and edge routing directly to your managed hosting platform or cloud Load Balancer (Vercel, Cloudflare, Fly.io, Railway, Cloud Run, or AWS ALB):

1. **Platform Edge Header & Routing Hygiene:**
   - Configure custom domains, HTTPS redirects, HSTS, and security headers declaratively in platform config files (`vercel.json`, `wrangler.toml`, Cloud LB/edge rules) or application middleware so edge policy stays versioned in Git.
   - Verify the exact forwarded client IP header supplied by your platform (`CF-Connecting-IP`, `Fly-Client-IP`, `X-Forwarded-For`) and configure backend `trusted_proxies` accordingly so rate-limiting cannot be spoofed.
2. **Origin Surface Discipline:**
   - Disable default platform preview/staging domain indexing (`X-Robots-Tag: noindex`) and ensure managed cloud origins do not leave unnecessary internal ports publicly accessible.

<!-- checklist -->
- [ ] Custom domain TLS, HTTPS redirects, and security headers are configured declaratively via platform config or app middleware
- [ ] Application code reads client IPs strictly from the platform's trusted forwarded header and blocks search indexing on preview/staging domains
