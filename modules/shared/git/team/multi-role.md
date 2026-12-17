---
id: git/team/multi-role
domain: git
group: team
title: Multi-Role Team Governance & CODEOWNERS
description: Cross-functional team review governance enforcing CODEOWNERS domain approvals, branch protection rules, and dedicated security/DB/ops sign-off
order: 31
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - git/team/solo
---

## Team Workflow: Multi-Role Governance & `CODEOWNERS`

Scale repository quality safely across multiple engineers and specialized roles (frontend, backend, database, security, platform/ops):

1. **Mandatory `.github/CODEOWNERS` Routing:**
   - Maintain a versioned `.github/CODEOWNERS` mapping sensitive directories to owning teams:
     - `db/migrations/**` -> `@org/db-owners` or `@org/backend-leads`
     - `contracts/**` -> `@org/api-owners` + `@org/frontend-leads`
     - `ops/**`, `.github/workflows/**` -> `@org/platform-ops`
     - `docs/adr/**`, security/auth modules -> `@org/security-owners` + tech lead
   - Enforce GitHub branch protection requiring at least one independent `CODEOWNERS` approval, dismissing stale approvals on new pushes, and blocking self-merged Pull Requests on protected branches.
2. **Structured PR Templates & Review SLAs:**
   - Standardize `.github/pull_request_template.md` requiring linked spec/issue, summary of behavioral change, migration/rollback notes, and verification evidence (test output or preview URL).
   - Keep Pull Requests small and reviewable so cross-role approvals complete within one business day without stalling delivery.

<!-- checklist -->
- [ ] `.github/CODEOWNERS` assigns explicit domain owners for migrations, API contracts, security/auth code, ops/CI workflows, and `docs/adr/`
- [ ] Protected branches require independent `CODEOWNERS` review, dismiss stale approvals on new commits, and block direct pushes
- [ ] Pull Requests use a structured template documenting spec links, verification evidence, and rollback impact
