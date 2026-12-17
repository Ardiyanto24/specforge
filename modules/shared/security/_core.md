---
id: security/_core
domain: security
group: _core
title: Security Core
description: Core cross-discipline security baseline spanning L3-L4 (OWASP Top 10 defense, fail-closed authz, zero error/secret leakage, safe crypto, and least privilege)
order: 10
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Core Security Engineering Standards

Apply these baseline security controls across every backend service, API boundary, data store, and background worker:

1. **Fail-Closed Authentication & Authorization:**
   - Default every protected endpoint, RPC method, and background action to **deny (`401 Unauthorized` / `403 Forbidden`)**. If identity verification, session lookup, or policy evaluation errors or returns an ambiguous result, fail closed rather than falling through.
   - Enforce object-level ownership and permission checks on the server for **every** resource fetch, mutation, and file download (anti-IDOR / OWASP Broken Object Level Authorization). Never rely solely on client-hidden UI controls or unverified client-supplied `user_id`/`role` fields.
2. **OWASP Top 10 Injection & Input Hygiene:**
   - Validate all external inputs against strict allowlist schemas (types, lengths, ranges, enums) at the application boundary before executing business logic.
   - Use parameterized queries or bound prepared statements for all database access, safe argument arrays (never shell string interpolation) for subprocesses, and outbound URL allowlists with private-IP/metadata-endpoint blocking (`169.254.169.254`, `127.0.0.0/8`, `10.0.0.0/8`) to prevent SSRF.
3. **Zero Internal Leakage & Safe Cryptography:**
   - **Never** return raw stack traces, SQL exceptions, internal hostnames, dependency versions, or secrets in API responses. Log full diagnostic detail server-side with secret redaction and return stable error codes to clients.
   - Hash passwords with **Argon2id** (preferred) or **bcrypt** (cost >= 12), generate session IDs and tokens exclusively with a cryptographically secure PRNG (at least 128 bits of entropy), and verify secrets, API keys, and HMAC signatures using constant-time comparison.
4. **Least Privilege & Secret Boundaries:**
   - Run application containers, database roles, and cloud IAM credentials with the minimum permissions required for their specific task.
   - Keep signing keys, API credentials, and encryption keys strictly outside source control and client bundles, with documented rotation procedures.

<!-- level: L4 -->
## Enterprise Threat Modeling & Security Governance (L4)

1. **Threat Model & ADR Gate:**
   - Record every trust-boundary change, new authentication/SSO integration, cryptographic scheme change, or tenant-isolation modification in `docs/adr/` and update `SECURITY_SPEC.md` before implementation.
2. **Defense-in-Depth Verification:**
   - Pair authorization and isolation controls with automated negative security tests (cross-user, cross-tenant, privilege-escalation, and replay tests) enforced as required CI checks before merge.
<!-- /level -->

<!-- checklist -->
- [ ] All protected routes and actions fail closed (`401`/`403`) on missing, expired, or indeterminate auth/policy checks and enforce server-side anti-IDOR ownership verification
- [ ] Inputs are schema-validated at boundaries, queries are parameterized, outbound requests block SSRF targets, and zero raw stack traces or DB internals leak to clients
- [ ] Passwords use Argon2id/bcrypt, tokens use >=128-bit CSPRNG entropy, secret/signature checks use constant-time comparison, and runtime credentials follow least privilege
<!-- level: L4 -->
- [ ] Trust-boundary and cryptographic changes are logged in `docs/adr/` and verified by automated negative security regression tests in CI
<!-- /level -->
