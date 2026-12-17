---
id: ops/secrets/env-vps
domain: ops
group: secrets
title: VPS Environment Files (.env.prod with Strict Permissions)
description: Self-hosted server secret management using restricted chmod 600 environment files outside Git, documented .env.example inventory, and explicit rotation runbooks
order: 40
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - ops/secrets/platform-managed
  - ops/secrets/secret-manager
---

## Secrets Management: VPS Environment Files

Manage secrets safely on self-hosted VPS infrastructure without committing credentials to Git or leaking them across server users:

1. **Strict Host File Permissions & Isolation:**
   - Store production secrets outside the Git working directory (for example `/etc/app/prod.env` or `/opt/app/secrets/.env.prod`) owned by the deploy/service user with `chmod 600` (`rw-------`) so no other local account can read them.
   - Reference the secret file via `env_file:` in `ops/docker-compose.prod.yml` rather than hardcoding secrets in Compose YAML or passing them as visible CLI arguments (`-e SECRET=...` exposes values in process lists).
2. **Secret Inventory & Rotation Discipline:**
   - Document every secret **name** (never values), owning service, and rotation trigger in `OPS_SPEC.md` and `ops/.env.example`.
   - Maintain a clean encrypted offline backup of critical recovery keys (such as `ENC_KEYS` in a team password manager like 1Password/Bitwarden) completely separate from database backups, and rotate credentials immediately on team member offboarding or suspected exposure.

<!-- checklist -->
- [ ] Production `.env` files live outside Git with `chmod 600` ownership and are injected via `env_file:` (never inline Compose YAML or CLI flags)
- [ ] Every secret name is documented in `ops/.env.example` and `OPS_SPEC.md`, with offline encrypted key custody separate from DB backups
