---
id: git/_core
domain: git
group: _core
title: Git Core
description: Universal Git hygiene spanning L1-L4 (Conventional Commits, atomic changes, anti-secret protection, AI agent gating, SemVer, and protected branch discipline)
order: 10
disciplines:
  - shared
min_level: L1
max_level: L4
---

## Core Git Hygiene & AI Agent Gating

Apply these universal repository rules across every project and engineering discipline:

1. **Conventional Commits & Atomic Scope:**
   - Format commit messages consistently using Conventional Commits:
     ```text
     <type>(<scope>): <concise present-tense summary without trailing period>
     ```
   - Allowed types: `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `test`, `ci`, `perf`, `contract`.
   - Keep each commit focused on a single logical unit of work so history stays readable and reverts cleanly.
2. **Repository Hygiene & Zero Secrets:**
   - Maintain a clean `.gitignore` excluding local environment files (`.env*` except `.env.example`), build artifacts, local caches, and private keys (`*.pem`, `*.key`).
   - **Never** commit real credentials, API tokens, or private keys to Git history.
3. **AI Coding Agent Action Gating:**
   - **Allowed autonomously:** local branch creation, atomic local commits, updating `.gitignore`, running local lint/typecheck/tests, and inspecting git status/diff.
   - **Requires explicit user approval first:** creating a new remote repository (`gh repo create`), pushing to a remote or force-pushing, merging Pull Requests into protected branches, creating production release tags, triggering manual production deploys, or modifying remote secrets.

<!-- level: L2+ -->
## Incremental Workflow & Pull Request Checks (L2+)

1. **Bottom-Up Atomic Commits:**
   - Build and commit changes incrementally from foundation upward without mixing unrelated modules in one commit (e.g. schema/migrations -> backend logic -> frontend UI -> tests).
2. **Automated PR Verification:**
   - Run automated lint, typecheck, build, and unit tests on every Pull Request before merging to the default branch.
<!-- /level -->

<!-- level: L3+ -->
## Production Release Discipline & Branch Protection (L3+)

1. **Protected Default Branch & Secret Scanning:**
   - Protect `main` against direct force pushes and unverified merges; enable automated secret scanning / push protection on the repository.
2. **SemVer, `CHANGELOG.md` & Explicit Image Tags:**
   - Version production releases with Semantic Versioning (`MAJOR.MINOR.PATCH`) and record user-facing changes in `CHANGELOG.md` (Keep a Changelog: Added, Changed, Fixed, Security).
   - Tag production artifacts and container images with explicit release versions or commit SHAs; **never** deploy mutable `:latest` tags in production.
<!-- /level -->

<!-- level: L4 -->
## Enterprise Governance & Auditability (L4)

1. **Signed Releases & Mandatory ADR Check:**
   - Require signed release tags (GPG/SSH) and verify that breaking architectural, schema, or security-boundary PRs include an approved record in `docs/adr/` before merge.
<!-- /level -->

<!-- checklist -->
- [ ] Commit messages follow Conventional Commits (`<type>(<scope>): <summary>`) with clean atomic scope
- [ ] `.gitignore` excludes local build artifacts and `.env*`, and zero real secrets or private keys are committed
- [ ] AI agents never create remote repos, push/force-push, merge protected branches, tag production releases, or alter secrets without explicit user approval
<!-- level: L2+ -->
- [ ] Changes are committed bottom-up across layers and verified by automated lint, typecheck, build, and test checks before merge
<!-- /level -->
<!-- level: L3+ -->
- [ ] Default branch is protected with secret scanning active, releases follow SemVer + `CHANGELOG.md`, and production builds avoid mutable `:latest` tags
<!-- /level -->
<!-- level: L4 -->
- [ ] Production release tags are cryptographically signed and breaking architectural PRs include an approved `docs/adr/` entry
<!-- /level -->
