---
id: bridges/conventions/api-versioning-url
domain: bridge
group: conventions
title: API Versioning - URL Path (/api/v1/...)
description: Explicit URL path versioning (/api/v1/...) with formal deprecation headers, sunset timelines, and non-breaking evolution rules
order: 63
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - bridges/conventions/api-versioning-none
---

<!-- target: frontend -->
## API Versioning Policy: URL Path Versioned (Frontend)

1. **Centralized Version Prefix & Deprecation Awareness:**
   - Configure the active API version prefix (`/api/v1`) in one centralized client config rather than hardcoding `/v1/` across individual feature hooks.
   - Log or surface `Deprecation` / `Sunset` response headers in non-production environments so frontend upgrades stay ahead of scheduled version retirements.

<!-- checklist -->
- [ ] Version prefix (`/api/v1`) is centralized in the API client configuration rather than scattered in components
- [ ] Breaking version upgrades migrate route groups cleanly without mixing incompatible DTO versions in one model

<!-- target: backend -->
## API Versioning Policy: URL Path Versioned (Backend)

1. **Strict Non-Breaking Guarantee Within a Major Version:**
   - Prefix all public and partner API routes with `/api/v1/...` (incrementing to `/api/v2/...` only for genuinely breaking contract changes, never for additive fields or new endpoints).
   - Never silently remove fields, tighten optional inputs into required inputs, or alter field data types/semantics inside an active `/api/v1/` contract.
2. **Formal Deprecation & Sunset Headers:**
   - When retiring an old version or endpoint, emit standard `Deprecation: true` and `Sunset: <HTTP-date>` headers (plus `Link: <docs>; rel="sunset"`) and track remaining traffic before removal.

<!-- checklist -->
- [ ] All public API routes live under `/api/v1/...` with zero breaking mutations inside a released major version
- [ ] Retired versions/endpoints emit `Deprecation` and `Sunset` headers and document migration timelines before removal
