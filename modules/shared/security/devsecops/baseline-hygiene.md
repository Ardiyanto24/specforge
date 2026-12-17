---
id: security/devsecops/baseline-hygiene
domain: security
group: devsecops
title: Baseline DevSecOps & Supply-Chain Hygiene
description: Lockfile pinning, secret-scanning hooks, periodic dependency vulnerability audits, and minimal container base-image hygiene
order: 60
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/devsecops/ci-security-gates
  - security/devsecops/strict-compliance-gate
---

## DevSecOps: Baseline Supply-Chain Hygiene

Prevent credential commits and known critical dependency flaws with low-friction hygiene suitable for lean production teams:

1. **Lockfile & Dependency Hygiene:**
   - Commit exact lockfiles (`pnpm-lock.yaml`, `go.sum`, `Cargo.lock`, `uv.lock`) and install in CI strictly with frozen-lockfile mode so builds never silently pull unverified transitive updates.
   - Run automated dependency vulnerability updates (Dependabot or Renovate) on a weekly schedule and patch `Critical`/`High` runtime CVEs promptly.
2. **Pre-Commit & Repository Secret Prevention:**
   - Enable GitHub secret scanning / push protection (or local `gitleaks` pre-commit checks) and maintain a thorough `.gitignore` covering `.env*`, private keys (`*.pem`, `*.key`), and credential dumps.
   - Immediately revoke and rotate any secret accidentally committed to Git history; rewriting history alone never makes a leaked credential safe.
3. **Minimal Pinned Container Images:**
   - Pin Docker base images to explicit minor/patch versions (never `:latest`) and rebuild base images periodically to absorb OS security patches.

<!-- checklist -->
- [ ] Dependency lockfiles are committed, CI installs with frozen lockfiles, and automated vulnerability alerts/PRs are enabled
- [ ] Secret scanning / push protection is active and any accidentally committed credential triggers immediate rotation
