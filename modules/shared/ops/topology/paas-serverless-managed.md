---
id: ops/topology/paas-serverless-managed
domain: ops
group: topology
title: Managed PaaS & Serverless Hosting
description: Fully managed compute platforms (Vercel, Cloudflare Workers/Pages, Fly.io, Railway, Cloud Run) handling TLS, scaling, and zero-downtime edge/container rollouts
order: 23
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - ops/topology/single-node-colocated
  - ops/topology/multi-node-separated
  - ops/topology/multi-instance-load-balanced
  - ops/topology/kubernetes-orchestrated
---

## Infrastructure Topology: Managed PaaS / Serverless

Leverage managed hosting platforms (Vercel, Cloudflare Workers/Pages, Fly.io, Railway, Render, or Google Cloud Run) to eliminate manual OS patching, TLS management, and load-balancer maintenance:

1. **Declarative Platform Config & Execution Constraints:**
   - Commit platform configuration files (`vercel.json`, `wrangler.toml`, `fly.toml`, `railway.toml`, or Cloud Run service YAML) to version control so routing, headers, memory, concurrency, and region placement stay reproducible.
   - Respect runtime limits explicitly: keep request handlers short-lived, avoid relying on ephemeral local disk writes, use HTTP-friendly database drivers or connection poolers (Hyperdrive, Neon HTTP, Turso, PgBouncer/Supavisor) to prevent connection exhaustion under burst autoscaling, and offload long-running jobs to queues.
2. **Environment Isolation & Cost Guardrails:**
   - Separate Preview/Staging and Production deployments into distinct projects/environments with separate secrets and databases.
   - Configure platform spending caps, concurrency ceilings (`max_instances`), and billing alerts to protect against runaway autoscaling or bot-driven invocation bills.

<!-- checklist -->
- [ ] Platform configuration files are committed to Git with separate Preview/Staging and Production environments and credentials
- [ ] Database connections use serverless-safe drivers or external connection poolers, and long-running work stays outside short-lived request handlers
- [ ] Autoscaling concurrency ceilings and billing/spend alerts are configured on the hosting platform
