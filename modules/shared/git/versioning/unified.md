---
id: git/versioning/unified
domain: git
group: versioning
title: Unified Repository Versioning (Single SemVer Tag)
description: Single repository-wide Semantic Versioning tag (vX.Y.Z) synchronizing frontend, backend, database migrations, and container releases cleanly
order: 40
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - git/versioning/scoped
---

## Versioning Strategy: Unified Repository SemVer (`vX.Y.Z`)

Maintain one shared Semantic Version across the repository when applications and services deploy together:

1. **Single Version Source & Tag Convention:**
   - Tag every production release as `vMAJOR.MINOR.PATCH` (e.g. `v1.4.2`) on the release commit on `main`.
   - Keep `CHANGELOG.md` at the repository root summarizing changes under that unified version, and stamp all container images and frontend error-tracker releases produced from that commit with the identical version string.
2. **SemVer Bump Rules:**
   - Bump `PATCH` for backward-compatible bug fixes and security patches, `MINOR` for backward-compatible features, and `MAJOR` for breaking public API or contract changes.

<!-- checklist -->
- [ ] Production releases use one unified repository-wide SemVer tag (`vX.Y.Z`) synchronized across `CHANGELOG.md`, container tags, and error-tracker releases
- [ ] Version bumps follow `MAJOR.MINOR.PATCH` discipline reflecting backward compatibility
