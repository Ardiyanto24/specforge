---
id: security/exposure/high-risk-regulated
domain: security
group: exposure
title: High-Risk / Regulated Exposure Profile
description: Strict security posture for fintech, high-value payments, healthcare, government, or multi-tenant B2B platforms requiring MFA, step-up auth, and strict compliance controls
order: 22
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/exposure/controlled-internal
  - security/exposure/public-standard
---

## Exposure Profile: High-Risk / Regulated

This system handles regulated personal data, high-value financial flows, or sensitive multi-organization assets where a security incident creates severe legal, financial, or safety impact:

1. **Mandatory MFA & Step-Up Re-Authentication:**
   - Require Multi-Factor Authentication (TOTP / WebAuthn passkeys) for all privileged roles and support MFA for all end users.
   - Enforce step-up re-authentication (fresh MFA challenge or recent auth timestamp check) before high-risk mutations: payout destination changes, API key creation, permission/role grants, bulk data exports, or account/tenant deletion.
2. **Strict Session Lifetimes & Dual-Control Sensitive Actions:**
   - Enforce short idle timeouts, device/session inventory with remote revocation, and automatic invalidation of all existing sessions upon password reset, MFA change, or privilege escalation.
   - Apply maker-checker (two-person approval) or explicit audit-logged justification for high-impact administrative overrides (manual ledger adjustments, cross-tenant support impersonation with time-boxed read-only tokens).
3. **Zero-Trust Internal Boundaries:**
   - Authenticate and encrypt service-to-service traffic over private networks, isolate production data strictly from non-production environments, and block ad-hoc production shell access without break-glass approval and session recording.

<!-- level: L4 -->
## Regulatory Assurance & Periodic Security Testing (L4)

1. **Formal Security Reviews & Penetration Testing:**
   - Maintain a living threat model and compliance control matrix in `SECURITY_SPEC.md`, schedule periodic external penetration tests for major releases, and track remediation SLAs for critical/high findings before production promotion.
<!-- /level -->

<!-- checklist -->
- [ ] Privileged accounts enforce mandatory MFA and high-risk mutations require step-up re-authentication
- [ ] Sessions enforce strict idle/absolute timeouts, remote revocation, and full invalidation on credential or privilege changes
- [ ] Administrative overrides and support impersonation are time-boxed, justification-logged, and isolated from non-production environments
<!-- level: L4 -->
- [ ] Threat model, compliance control mapping, and penetration-test remediation SLAs are tracked in `SECURITY_SPEC.md`
<!-- /level -->
