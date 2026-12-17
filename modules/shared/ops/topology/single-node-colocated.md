---
id: ops/topology/single-node-colocated
domain: ops
group: topology
title: Single-Node Colocated VPS (Docker Compose)
description: Single-server deployment hosting reverse proxy, application services, and database together via Docker Compose with strict resource caps and off-site backups
order: 20
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - ops/topology/multi-node-separated
  - ops/topology/multi-instance-load-balanced
  - ops/topology/paas-serverless-managed
  - ops/topology/kubernetes-orchestrated
  - backend/topology/serverless-functions
  - backend/topology/microservices
---

## Infrastructure Topology: Single-Node Colocated VPS

Operate all core containers (reverse proxy, frontend/backend app, and database/cache) cleanly on one VPS using Docker Compose with strict resource and recovery discipline:

1. **Resource Isolation & Host Protection:**
   - Assign explicit `mem_limit` and `cpus` reservations to every container in `ops/docker-compose.prod.yml` so an application memory spike cannot trigger the Linux OOM killer against the database process.
   - Configure host firewall (`ufw`/`nftables`) allowing only SSH (key-only, password auth disabled, non-root admin user) plus `80`/`443` through the reverse proxy; keep DB and app ports strictly on the internal Docker bridge network.
2. **Mandatory Off-Site Backup & Single-Host Awareness:**
   - Because compute and database share one physical/virtual disk, **off-site encrypted backups** to an independent storage provider are non-negotiable (local disk snapshots alone do not survive host loss).
   - Monitor host disk usage, inode pressure, and swap usage closely, and document the upgrade trigger to `multi-node-separated` or `multi-instance-load-balanced` in `OPS_SPEC.md` when traffic or availability requirements outgrow one host.

<!-- checklist -->
- [ ] `ops/docker-compose.prod.yml` enforces explicit CPU/memory limits per service so app spikes cannot OOM-kill the colocated database
- [ ] Host firewall exposes only key-only SSH and `80`/`443`, while DB and internal services remain on private Docker networks
- [ ] Automated encrypted backups copy off-host to an independent storage provider with documented restore steps
