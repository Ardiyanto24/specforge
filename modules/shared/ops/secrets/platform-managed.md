---
id: ops/secrets/platform-managed
domain: ops
group: secrets
title: Platform-Managed Secrets (PaaS / CI Vault)
description: Scoped environment secrets managed natively by PaaS hosting and CI providers (Vercel, Cloudflare, Fly.io, Railway, GitHub Environments) with strict environment separation
order: 41
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - ops/secrets/env-vps
  - ops/secrets/secret-manager
---

## Secrets Management: Platform-Managed Secrets

Store and inject runtime secrets natively through your hosting platform and CI environment vaults (Vercel Environment Variables, Cloudflare Wrangler Secrets, Fly Secrets, Railway Variables, GitHub Environments):

1. **Strict Environment Scoping & Least-Privilege Access:**
   - Scope every secret explicitly to `Development`, `Preview/Staging`, or `Production` environments; never share production database URLs, Stripe/Midtrans live keys, or signing secrets with PR Preview builds.
   - Restrict production secret write/reveal permissions to senior operators and enable audit logs on the platform dashboard whenever available.
2. **Synchronized Schema & CI Masking:**
   - Keep `ops/.env.example` and `OPS_SPEC.md` strictly synchronized with all required platform variable names so onboarding and disaster recovery never rely on guesswork.
   - Ensure CI workflows mask secret outputs, gate production deployment environments behind explicit reviewers where needed, and avoid leaking platform secrets into third-party build logs.

<!-- checklist -->
- [ ] Platform secrets are strictly scoped per environment (`dev` vs `preview/staging` vs `prod`) with zero live secrets accessible to untrusted PR previews
- [ ] Required secret names are synchronized with `ops/.env.example` and `OPS_SPEC.md`, with masked CI outputs and restricted production secret edit access
