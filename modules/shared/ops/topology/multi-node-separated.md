---
id: ops/topology/multi-node-separated
domain: ops
group: topology
title: Multi-Node Role-Separated Topology
description: Dedicated nodes separated by role (e.g. edge/frontend PaaS + private application VPS + isolated database VPS) connected over encrypted private networking
order: 21
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - ops/topology/single-node-colocated
  - ops/topology/multi-instance-load-balanced
  - ops/topology/paas-serverless-managed
  - ops/topology/kubernetes-orchestrated
---

## Infrastructure Topology: Multi-Node Role-Separated

Separate frontend, application compute, and stateful data tiers onto independent hosts/services so noisy neighbors, deployments, and scaling needs remain isolated:

1. **Tier Separation & Private Encrypted Mesh:**
   - Deploy each tier onto its designated node or platform per `OPS_SPEC.md` (for example: Frontend on Vercel/Cloudflare or edge node, Backend API + workers on an App VPS, PostgreSQL + Redis on a dedicated Database VPS or managed DB).
   - Connect App and Database nodes exclusively over a **private VPC network** or encrypted overlay mesh (WireGuard/Tailscale) with TLS enabled on DB/Redis connections; block all public internet access to DB/cache nodes at the firewall/security-group layer.
2. **Independent Scaling, Patching & Placement Map:**
   - Maintain a clear placement inventory in `OPS_SPEC.md` detailing host roles, private IPs/DNS names, open ports, and sizing per node.
   - Keep database host OS updates, disk expansion, and memory tuning (`shared_buffers`, `work_mem`) independent from application container restarts so routine app deploys never interrupt database uptime.

<!-- checklist -->
- [ ] Frontend, application compute, and database/cache tiers run on separate nodes/services documented in `OPS_SPEC.md`
- [ ] App-to-DB/cache traffic flows exclusively over private VPC or encrypted WireGuard/Tailscale links with public DB ports firewalled off
- [ ] Application deploys and container restarts operate independently without restarting or starving the database host
