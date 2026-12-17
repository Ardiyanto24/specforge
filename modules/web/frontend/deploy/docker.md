---
id: frontend/deploy/docker
domain: frontend
group: deploy
title: Docker Container
description: Multi-stage non-root Docker container build (standalone output or static Nginx) with healthcheck and runtime env discipline
order: 91
disciplines:
  - web
min_level: L2
max_level: L4
conflicts:
  - frontend/deploy/static-hosting
  - frontend/deploy/vps-direct
  - frontend/deploy/vercel
  - frontend/deploy/cloudflare
---

## Frontend Deployment: Docker Container

1. **Multi-Stage Minimal Image & Non-Root User:**
   - Use a multi-stage `Dockerfile` (pinned base tag like `node:22-alpine` or `nginx:1.27-alpine`, never `:latest`) separating dependency install (`pnpm install --frozen-lockfile`), build, and lean runtime stages.
   - For Next.js SSR/BFF containers, enable `output: "standalone"` and copy only `.next/standalone`, `.next/static`, and `public/`. Run the runtime process as a non-root user (`USER node` / dedicated UID).
2. **Build-Time vs Runtime Environment Separation:**
   - Keep server-only secrets (`API_URL`, `BFF_SERVICE_SECRET`, `SESSION_SECRET`) strictly as runtime container environment variables; **never** pass private secrets via Docker `ARG` or bake them into image layers.
3. **Healthcheck & Signal Handling:**
   - Expose a lightweight `/api/health` (or static `/healthz`) endpoint returning `200 OK` without querying heavy external dependencies, and ensure PID 1 handles `SIGTERM` gracefully.

<!-- checklist -->
- [ ] Frontend `Dockerfile` uses pinned base images, multi-stage builds, `--frozen-lockfile`, and runs as a non-root user
- [ ] Private server secrets are injected only at container runtime (never via `ARG` or baked into image layers)
- [ ] Container exposes a fast healthcheck endpoint and exits cleanly on `SIGTERM`
