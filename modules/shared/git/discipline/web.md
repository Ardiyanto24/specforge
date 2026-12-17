---
id: git/discipline/web
domain: git
group: discipline
discipline_delta: web
title: Web Git & CI/CD Delta
description: Strictly Web-specific Git and CI rules (lockfile pinning, build output hygiene, PR preview deploys, path-based CI, and contract/migration verification)
order: 15
disciplines:
  - web
min_level: L1
max_level: L4
---

## Web Workspace Lockfile & Build Hygiene

Apply these Web-specific repository rules across frontend and fullstack web workspaces:

1. **Single Lockfile Pinning:**
   - Commit the project's single canonical lockfile (`pnpm-lock.yaml` for JS/TS workspaces, plus backend lockfiles such as `go.sum`, `Cargo.lock`, or `uv.lock` when present) and forbid mixing multiple JS lockfiles (`package-lock.json`, `yarn.lock`).
   - Exclude generated web build directories (`.next/`, `dist/`, `out/`, `.astro/`, `.vite/`, `coverage/`) from Git tracking.

<!-- level: L2+ -->
## PR Preview Deployments & Web CI (L2+)

1. **Automated PR Previews:**
   - Publish ephemeral preview deployments for frontend Pull Requests (Vercel, Cloudflare Pages, or staging preview URLs) wired strictly to non-production APIs/databases so UI and responsive behavior can be reviewed live before merge.
2. **Frozen-Lockfile Builds:**
   - Run CI installs with `--frozen-lockfile` and execute the full production frontend build (`pnpm build`) on every PR to catch broken imports, SSR prerender errors, or missing types early.
<!-- /level -->

<!-- level: L3+ -->
## Path-Based CI, API Contract Sync & Migration Checks (L3+)

1. **Path-Filtered Workflows (`paths:`):**
   - Scope GitHub Actions jobs using explicit `paths:` filters (`frontend/**`, `backend/**`, `db/**`, `contracts/**`, `ops/**`) so unrelated changes skip unaffected build pipelines while keeping required status checks deterministic.
2. **Contract & Migration Verification Gates:**
   - Any PR touching `contracts/**` (OpenAPI, GraphQL schema, Protobuf, or shared TypeScript contracts) must run codegen/type-sync verification proving generated server stubs and frontend clients have zero uncommitted drift.
   - Any PR touching `db/migrations/**` must validate migration ordering, up/down syntax, and clean application against an ephemeral test database in CI.
<!-- /level -->

<!-- level: L4 -->
## Multi-App Monorepo Graph & Contract Compatibility (L4)

1. **Affected-Graph Caching & Breaking-Contract Gate:**
   - Use workspace-graph affected task execution (Turborepo/Nx) with remote build caching for multi-app repositories and run automated OpenAPI/GraphQL breaking-change diff checks blocking unintended consumer breakage.
<!-- /level -->

<!-- checklist -->
- [ ] Web workspace commits one canonical lockfile (`pnpm-lock.yaml`) with zero mixed lockfiles
- [ ] Generated web build outputs (`.next/`, `dist/`, `out/`, `.astro/`, `.vite/`) are excluded from Git tracking
<!-- level: L2+ -->
- [ ] PRs run frozen-lockfile production builds in CI and expose ephemeral preview URLs pointing strictly to non-production backends
<!-- /level -->
<!-- level: L3+ -->
- [ ] CI uses `paths:` filters across web/backend/db/contracts and verifies zero contract codegen drift plus clean test-DB migration runs
<!-- /level -->
<!-- level: L4 -->
- [ ] Multi-app CI uses affected-graph caching and blocks unintended breaking API/design-system contract changes
<!-- /level -->
