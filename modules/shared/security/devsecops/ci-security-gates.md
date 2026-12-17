---
id: security/devsecops/ci-security-gates
domain: security
group: devsecops
title: Automated CI Security Gates (SAST, SCA & Secret Scan)
description: Blocking CI pipeline gates running secret scanning, SAST static analysis, dependency/container vulnerability scans, and pinned GitHub Actions SHAs
order: 61
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/devsecops/baseline-hygiene
  - security/devsecops/strict-compliance-gate
---

## DevSecOps: Automated CI Security Gates

Enforce automated, blocking security checks on every Pull Request before code reaches protected branches or production registries:

1. **Blocking PR Security Pipeline:**
   - **Secret Scanning:** run `gitleaks` or `trufflehog` on PR diffs and fail the build on any matched credential, private key, or token.
   - **SAST (Static Application Security Testing):** run language-appropriate security linters (`semgrep`, `gosec`, `bandit`, `cargo audit`, ESLint security rules) blocking merges on high-severity findings.
   - **SCA & Container Scanning:** run `pnpm audit` / `govulncheck` / `pip-audit` / `trivy` on built production container images, failing CI on unwaived `Critical` or `High` vulnerabilities with available fixes.
2. **CI/CD Workflow Supply-Chain Hardening:**
   - Pin third-party GitHub Actions to **full commit SHAs** (with version comments) instead of mutable tags like `@v4`, and declare minimal `permissions:` blocks (`contents: read`) on every workflow job.
   - Never expose production deployment secrets to forked or untrusted Pull Request workflows.
3. **Time-Boxed Risk Waivers:**
   - Any temporary suppression of a false positive or upstream CVE without a patch requires an explicit expiration date, tracking issue, and reviewer approval in the waiver file.

<!-- checklist -->
- [ ] CI runs blocking secret scanning, SAST, dependency SCA, and container image vulnerability scans on every Pull Request
- [ ] Third-party CI actions are pinned to immutable commit SHAs with least-privilege `permissions:` and zero prod secrets exposed to untrusted PRs
- [ ] Security scanner waivers require documented justification, owner, and expiration date
