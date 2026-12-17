---
id: frontend/deploy/vps-direct
domain: frontend
group: deploy
title: Direct VPS Runtime (systemd / Static Proxy)
description: Run frontend builds directly on a VPS managed by systemd or served directly from Caddy/Nginx without Docker overhead
order: 92
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - frontend/deploy/static-hosting
  - frontend/deploy/docker
  - frontend/deploy/vercel
  - frontend/deploy/cloudflare
---

## Frontend Deployment: Direct VPS Runtime

1. **Process Supervision & Loopback Binding:**
   - For SSR/Node runtimes, run the server under `systemd` (or equivalent process manager) using a dedicated unprivileged OS user, pinned Node.js LTS version, automatic restart policies, and strict localhost binding (`127.0.0.1:<port>`) behind Caddy or Nginx.
   - For static SPA/SSG output, serve directly from Caddy/Nginx with atomic symlink release swaps (`releases/<sha>` -> `current`) so deploys never expose half-copied asset directories.
2. **Scoped Environment File Permissions:**
   - Store server-only runtime secrets in a root/service-owned env file (`chmod 600`) loaded by `systemd` `EnvironmentFile=`, never inside the web-served static root directory.
3. **Clean Rollback Path:**
   - Retain at least the previous 2-3 release directories/builds so rolling back a broken frontend release takes seconds via symlink flip + service reload.

<!-- checklist -->
- [ ] SSR runtimes run under an unprivileged service user bound strictly to `127.0.0.1` behind a reverse proxy, or static bundles use atomic release swaps
- [ ] Runtime env files have `chmod 600` permissions outside the public web root
- [ ] Previous release artifacts are retained for rapid rollback
