---
id: ops/secrets/secret-manager
domain: ops
group: secrets
title: Dedicated Secret Manager & Automated Rotation
description: Centralized enterprise secrets vault (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault, Doppler, or Infisical) with IAM/OIDC auth, audit logs, and automated rotation
order: 42
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - ops/secrets/env-vps
  - ops/secrets/platform-managed
---

## Secrets Management: Dedicated Secret Manager

Centralize credentials, signing keys, and encryption keys inside a dedicated Secret Manager (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault, Infisical, or Doppler) with zero static secret files on servers:

1. **Identity-Based Secret Retrieval & Zero Long-Lived Static Keys:**
   - Authenticate services and CI pipelines to the Secret Manager via workload identity (AWS IAM Role / IRSA, GCP Workload Identity, OIDC federation, or short-lived AppRole tokens) rather than baking permanent vault master tokens onto hosts.
   - Inject secrets strictly at runtime into process memory or ephemeral tmpfs mounts (`External Secrets Operator`, sidecar agent, or SDK bootstrap), never writing plaintext secrets to persistent disks or container layers.
2. **Automated Rotation, Versioning & Access Auditing:**
   - Enforce scheduled automatic rotation for database credentials, JWT/webhook signing keys (supporting dual-key overlap windows), and third-party API secrets on cadences recorded in `OPS_SPEC.md`.
   - Enable immutable access audit logging on every secret read, update, and policy change, alerting immediately on unauthorized or anomalous secret retrieval bursts.

<!-- checklist -->
- [ ] Services retrieve secrets at runtime via workload identity/OIDC from a centralized Secret Manager with zero plaintext secret files persisted on disk
- [ ] Database credentials, signing keys, and API tokens support dual-version zero-downtime rotation on schedules documented in `OPS_SPEC.md`
- [ ] All secret reads and mutations emit centralized audit logs monitored for anomalous access
