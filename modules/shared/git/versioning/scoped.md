---
id: git/versioning/scoped
domain: git
group: versioning
title: Scoped Per-App / Per-Package Versioning
description: Independent scoped SemVer tags (e.g. web@v2.1.0, admin@v1.4.0, api@v3.0.1, ui@v1.2.0) for multi-app monorepos and shared packages with per-package changelogs
order: 41
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - git/versioning/unified
---

## Versioning Strategy: Scoped Per-App / Per-Package SemVer

Use independent scoped tags when multiple apps, services, or shared packages in one monorepo ship on different cadences:

1. **Scoped Tag & Changelog Convention:**
   - Format Git tags unambiguously as `<package-or-app>@vMAJOR.MINOR.PATCH` (for example `web@v2.1.0`, `admin@v1.4.0`, `api@v3.0.1`, `design-system@v1.2.0`).
   - Maintain per-package `CHANGELOG.md` files (automated cleanly via Changesets or Release Please) so each consumer team sees exact breaking changes and migration notes for the package they depend on.
2. **Independent CI Triggering & Dependency Pinning:**
   - Scope CI release workflows to trigger only on matching tag patterns (`tags: ['api@v*']`, `tags: ['web@v*']`), building and tagging only the affected deployable artifact.
   - Treat shared internal packages (such as `packages/design-system` or `packages/contracts`) with strict SemVer discipline so breaking changes require explicit consumer migration PRs.

<!-- checklist -->
- [ ] Release tags follow `<scope>@vX.Y.Z` with per-app/per-package changelogs managed consistently (e.g. Changesets or Release Please)
- [ ] CI release pipelines trigger strictly per matching tag scope and avoid rebuilding or redeploying unaffected apps
