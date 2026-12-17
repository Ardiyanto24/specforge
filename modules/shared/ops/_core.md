---
id: ops/_core
domain: ops
group: _core
title: Infrastructure & Ops Core
description: Core cross-discipline operational standards spanning L2-L4 (ops/ layout, secret boundaries, environment isolation, Docker hygiene, private DB networking, deploy/rollback order, and backup alignment)
order: 10
disciplines:
  - shared
min_level: L2
max_level: L4
---

## Core Operational & Secret Hygiene Standards

Apply these foundational operational rules so deployments stay reproducible, secure, and recoverable:

1. **Standard `ops/` Directory & Environment Templates:**
   - Keep operational manifests, reverse-proxy configs, backup/restore helpers, and deployment scripts organized under `ops/` alongside an up-to-date `.env.example` containing safe dummy placeholders and clear variable descriptions.
2. **Strict Secret Categorization:**
   - Separate configuration cleanly into **Public Config** (safe for end users), **Server Config** (non-sensitive runtime flags), and **Secrets** (database URLs, signing keys, API credentials, encryption keys).
   - **Never** bake secrets into `Dockerfile` (`ARG`/`ENV`), commit real `.env` files to Git, or print secret values during startup validation errors. Fail fast on boot when required secrets are missing.
3. **Safe Deployment & Pre-Change Backup Hygiene:**
   - Verify a recent snapshot or backup exists before running destructive operations or schema migrations, execute migrations as an explicit pre-rollout step, and confirm `/healthz` passes after deployment.

<!-- level: L3+ -->
## Production Environment Isolation, Docker & Network Hardening (L3+)

1. **Strict `dev` / `staging` / `prod` Isolation:**
   - Isolate production databases, caches, storage buckets, webhook secrets, and third-party API keys completely from `dev` and `staging`. Never share credentials or live user data across environments.
2. **Production Container Hygiene:**
   - Build containers with **multi-stage Dockerfiles** on minimal pinned base images (explicit minor/patch versions; **zero `:latest`** in production), running processes as a dedicated **non-root user** with a complete `.dockerignore`.
   - Declare explicit CPU/memory `resource limits`, `HEALTHCHECK` probes (`/healthz` or `/readyz`), graceful `SIGTERM` handling, and bounded container log rotation (`max-size`, `max-file`).
3. **Private Internal Networking & Standardized Deploy Order:**
   - **Never** bind PostgreSQL (`5432`), MySQL (`3306`), Redis/Valkey (`6379`), or internal backend ports to `0.0.0.0` on public hosts; expose only intentional edge/reverse-proxy ports (`80`/`443`) and route service traffic over private networks.
   - Follow the deterministic production deploy order: **(1) verify fresh backup/snapshot -> (2) run backward-compatible DB migration step -> (3) roll out new app image tag -> (4) verify `/readyz` and startup logs**, ensuring instant rollback to the prior version tag.
   - Synchronize automated backup schedules, off-site encrypted storage, and restore drills directly with `DATABASE_GUIDE.md` (`backup-dr`), keeping encryption keys (`ENC_KEYS`) strictly separated from DB hosts and backup archives.
<!-- /level -->

<!-- level: L4 -->
## Enterprise Infrastructure Governance & DR Drills (L4)

1. **Infrastructure as Code (IaC) & Reproducible DR:**
   - Manage production cloud topology, IAM roles, VPC/subnet rules, and load balancers via reviewed Infrastructure as Code (Terraform/OpenTofu/Pulumi/Helm) with zero ad-hoc console drift.
   - Run scheduled failover and disaster-recovery drills measuring actual RTO/RPO against `OPS_SPEC.md`, and record major topology or region shifts in `docs/adr/`.
<!-- /level -->

<!-- checklist -->
- [ ] Operational files and `.env.example` live under `ops/`, with zero real secrets committed to Git, baked into Dockerfiles, or printed in startup logs
- [ ] Database migrations execute as an explicit step separate from app startup, and deployments verify backup status plus health checks
<!-- level: L3+ -->
- [ ] `dev`/`staging`/`prod` environments are strictly isolated, containers use pinned multi-stage non-root builds with resource limits and log rotation, and DB/cache ports never bind to `0.0.0.0`
- [ ] Deploy sequence runs backup check -> migration -> versioned rollout -> `/readyz` verification, with backup/restore scripts synced to `DATABASE_GUIDE.md` and `ENC_KEYS` separated from backups
<!-- /level -->
<!-- level: L4 -->
- [ ] Production topology is managed as reviewed Infrastructure as Code, DR/failover drills verify `OPS_SPEC.md` RTO/RPO, and major infra changes are recorded in `docs/adr/`
<!-- /level -->
