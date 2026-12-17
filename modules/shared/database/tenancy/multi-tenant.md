---
id: database/tenancy/multi-tenant
domain: database
group: tenancy
title: Multi-Tenant SaaS Data Model
description: Hard-isolated B2B multi-tenant persistence requiring tenant_id on all tenant tables, composite tenant-scoped FKs/uniqueness, and DB or ABAC isolation enforcement
order: 81
disciplines:
  - shared
min_level: L4
max_level: L4
requires:
  - tenant:isolation
conflicts:
  - database/tenancy/single-tenant
---

## Tenancy Model: Multi-Tenant (Hard Isolation)

Enforce strict organizational isolation across every table, index, cache key, background job, and storage path:

1. **Mandatory `tenant_id`, Composite Uniqueness & Cross-Tenant FK Safety:**
   - Include a non-null `tenant_id uuid NOT NULL` column on **every** tenant-owned table, indexed as the leading column of primary lookup indexes (`(tenant_id, ...)`).
   - Scope natural unique keys per tenant (`UNIQUE (tenant_id, slug)`, `UNIQUE (tenant_id, invoice_number)`) rather than globally, unless an identifier is genuinely global (such as platform-wide login email).
   - Use composite foreign keys (`FOREIGN KEY (tenant_id, customer_id) REFERENCES customers (tenant_id, id)`) on critical relations so a child record in Tenant A can never reference a parent record belonging to Tenant B.
2. **Trusted Tenant Context & Cross-Layer Propagation:**
   - Derive `tenant_id` strictly from verified server-side session claims, subdomain/custom-domain mapping + membership verification, or scoped API key metadata; **never** trust an unverified `tenant_id` from a JSON body or query parameter.
   - Prefix every Redis cache key (`tenant:{tenant_id}:...`), S3 object storage path (`tenants/{tenant_id}/...`), search filter, and background job payload with `tenant_id`, and enforce the active isolation mechanism (`rls`, `multi-role`, or `abac-tenant-isolated`) uniformly across all entry points.

<!-- checklist -->
- [ ] Every tenant-owned table includes `tenant_id NOT NULL`, leading `(tenant_id, ...)` indexes, and composite `(tenant_id, ...)` unique/FK constraints where applicable
- [ ] `tenant_id` is derived strictly from verified server-side auth/membership context (never trusted from unvalidated client input)
- [ ] Cache keys, object storage prefixes, background jobs, and search queries all scope by `tenant_id` with automated cross-tenant negative tests
