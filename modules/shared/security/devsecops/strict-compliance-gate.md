---
id: security/devsecops/strict-compliance-gate
domain: security
group: devsecops
title: Strict Compliance, SBOM & Signed Artifact Gate
description: Enterprise supply-chain security enforcing CycloneDX/SPDX SBOM generation, SLSA provenance and Cosign image signing, DAST scans, and formal CVE remediation SLAs
order: 62
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - security/devsecops/baseline-hygiene
  - security/devsecops/ci-security-gates
---

## DevSecOps: Strict Compliance, SBOM & Signed Artifact Gate

Provide verifiable supply-chain integrity and audit-ready release evidence for regulated enterprise platforms:

1. **SBOM Generation & Signed Immutable Artifacts:**
   - Generate a machine-readable Software Bill of Materials (**CycloneDX** or **SPDX**) for every production build and attach it to the release artifact.
   - Sign production container images and release bundles cryptographically (**Sigstore Cosign** / OIDC keyless or KMS-backed keys) with SLSA build provenance, and verify signatures at deployment/admission time (`image@sha256:...` digest pinning).
2. **Full SAST, SCA, IaC & Staging DAST Gates:**
   - Enforce blocking SAST, secret scanning, dependency license/CVE policy checks, and Infrastructure-as-Code scanning (`checkov` / `trivy config`) on every Pull Request.
   - Run automated Dynamic Application Security Testing (DAST, e.g. OWASP ZAP baseline/API scan) against staging builds prior to production release promotion.
3. **Formal CVE SLAs & Two-Person Release Governance:**
   - Enforce documented remediation SLAs (`Critical <= 24h`, `High <= 7d`, `Medium <= 30d`), require independent security/code-owner sign-off for waiver approvals, and restrict production release promotion to protected CI environments with audit logs.

<!-- checklist -->
- [ ] Every production build emits a CycloneDX/SPDX SBOM and cryptographically signed container image verified by digest at deployment time
- [ ] Blocking PR gates cover secret scan, SAST, SCA/license policy, and IaC scanning, paired with staging DAST before production promotion
- [ ] Formal CVE remediation SLAs and two-person security approval govern any temporary vulnerability waiver or production promotion
