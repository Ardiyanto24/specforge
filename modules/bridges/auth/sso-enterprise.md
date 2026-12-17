---
id: bridges/auth/sso-enterprise
domain: bridge
group: auth
title: Enterprise Per-Tenant SSO (SAML 2.0 / OIDC)
description: Organization-scoped enterprise Single Sign-On supporting per-tenant SAML/OIDC IdP discovery, strict tenant claim binding, and JIT/SCIM lifecycle
order: 55
disciplines:
  - shared
min_level: L4
max_level: L4
---

<!-- target: frontend -->
## Auth Transport: Enterprise SSO (Frontend)

1. **Tenant Discovery & SP-Initiated Login UX:**
   - Provide clean email-domain or organization-slug SSO discovery that routes enterprise users straight to their tenant's configured IdP without leaking whether arbitrary personal emails exist in other tenants.
   - Surface actionable error screens for unmapped SSO groups, expired IdP certificates, or disabled SCIM accounts rather than opaque login loops.

<!-- checklist -->
- [ ] Login UI supports tenant SSO discovery (domain or org slug) without enumerating users across tenants
- [ ] SSO failure states (expired cert, disabled user, missing role mapping) render clear supportable recovery copy

<!-- target: backend -->
## Auth Transport: Enterprise SSO (Backend)

1. **Strict Per-Tenant IdP Binding & SAML/OIDC Verification:**
   - Validate SAML assertions (XML signature against the tenant's pinned IdP certificate, `AudienceRestriction`, `Recipient`, `NotBefore`/`NotOnOrAfter`, `InResponseTo` anti-replay) or OIDC tokens strictly against the **specific tenant's** IdP configuration (never accept a valid assertion from Tenant A's IdP to log into Tenant B).
   - Map IdP groups/claims to internal tenant roles declaratively, enforce `SSO-only` lock when a tenant disables password fallback, and support deterministic JIT provisioning or SCIM deprovisioning.

<!-- checklist -->
- [ ] SAML/OIDC verification pins each assertion/token strictly to the target tenant's IdP config and rejects replayed or cross-tenant assertions
- [ ] Role mapping, optional SSO-only enforcement, and JIT/SCIM deprovisioning are handled cleanly on the server

<!-- target: database -->
## Enterprise SSO Configuration Storage (Database)

1. **Isolated Per-Tenant IdP Registry:**
   - Store per-tenant `sso_connections` keyed by `tenant_id` with verified domain ownership records (`verified_at` via DNS TXT check before activating domain-based routing) and encrypted IdP client secrets / certificate expiry metadata.

<!-- checklist -->
- [ ] Per-tenant SSO domains require verified ownership before automatic email-domain routing activates
- [ ] IdP client secrets are stored encrypted and IdP certificate expiration timestamps are tracked for renewal alerts

<!-- target: security -->
## Enterprise SSO Security Hardening (Security)

1. **Anti-Domain-Hijacking & XML Security:**
   - Prevent domain spoofing by requiring DNS verification before binding an email domain to a tenant IdP, and disable XML External Entities (XXE) / DTD expansion in SAML parsers.
   - Audit every SSO configuration edit, certificate rotation, and login assertion failure in the immutable security audit log.

<!-- checklist -->
- [ ] SAML parser disables XXE/DTD expansion and tenant domain routing requires verified ownership
- [ ] All SSO config changes, cert rotations, and failed SSO assertions emit structured security audit events
