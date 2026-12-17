---
id: observability/uptime/basic-health-ping
domain: observability
group: uptime
title: Basic External Health Ping & TLS Expiry Check
description: External uptime monitoring probing public endpoints and /healthz every 1-5 minutes alongside automated TLS certificate expiration checks
order: 40
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - observability/uptime/multi-step-synthetic
---

## Uptime & Probes: Basic External Health Ping

Verify public availability from outside your hosting provider so DNS, TLS, reverse proxy, or full-host outages are detected independently of internal infrastructure:

1. **External Endpoint & Readiness Probing:**
   - Configure an external uptime monitor (Better Stack, Uptime Kuma on a separate host/region, Checkly, or Pingdom) polling the primary public URL and backend `/healthz` (or public readiness endpoint) every 1 to 5 minutes from at least two geographic regions.
   - Require confirmation across multiple consecutive failed checks (e.g. 2 failures) before paging to avoid transient single-packet false alarms.
2. **TLS Certificate & Domain Expiry Monitoring:**
   - Enable automated alerts for TLS certificate expiration (`<= 14 days` Warning, `<= 7 days` Critical) and domain DNS resolution failures so auto-renewal failures never cause sudden HTTPS outages.

<!-- checklist -->
- [ ] External uptime probes run outside the primary hosting provider across >=2 regions checking primary public URLs and health endpoints
- [ ] Automated alerts monitor TLS certificate expiration (`<= 14d` Warning / `<= 7d` Critical) and require multi-check confirmation to reduce noise
