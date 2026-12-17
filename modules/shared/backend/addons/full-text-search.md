---
id: backend/addons/full-text-search
domain: backend
group: addons
title: Full-Text Search & Indexing
description: Production search architecture covering PostgreSQL tsvector/pg_trgm or dedicated search engines (Meilisearch, Typesense, OpenSearch) with safe index sync and tenant scoping
order: 63
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Backend Add-on: Full-Text Search & Indexing

Implement fast, resilient search without turning primary transactional tables into unindexed full-table scans:

1. **Right-Sized Engine & Query Safety:**
   - Start with native PostgreSQL full-text search (`tsvector` generated column + `GIN` index + `pg_trgm` for typo/prefix matching) before adding external search infrastructure unless facet scale, typo-tolerance, or ranking complexity justifies **Meilisearch**, **Typesense**, or **OpenSearch**.
   - **Never** run leading-wildcard `LIKE '%term%'` scans on unindexed large tables; sanitize/parameterize search syntax so special operator characters never trigger query parser errors or regex DoS.
   - Always cap search query length, page size, and execution timeout.
2. **Asynchronous Index Synchronization & Reindex Path:**
   - When using an external search engine, treat the primary database as the single source of truth. Synchronize index updates asynchronously via outbox/background workers with idempotent upserts (`document_id` + `updated_at` version guard) so an external search outage never breaks transactional writes.
   - Maintain a repeatable, zero-downtime full reindex script (alias swap or versioned index rebuild) for schema/ranking updates.
3. **Authorization & Tenant Filtering at Query Time:**
   - Always inject mandatory visibility, soft-delete (`deleted_at IS NULL`), and `tenant_id` / ACL filters directly into the search query server-side; never post-filter restricted documents in application memory after fetching top-K hits.

<!-- checklist -->
- [ ] Search queries avoid unindexed leading-wildcard `LIKE` scans, enforce bounded query length/page size, and apply server-side tenant/ACL filters inside the search query
- [ ] External search indexes sync asynchronously from the authoritative DB with idempotent upserts and a zero-downtime reindex workflow
