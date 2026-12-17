---
id: database/timestamp/app-managed
domain: database
group: timestamp
title: Application-Managed updated_at
description: Explicit UTC updated_at assignment in repository mutations using an injected Clock interface for deterministic unit tests and engine portability
order: 101
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - database/timestamp/db-trigger
---

## Timestamp Management: Application-Managed (`updated_at`)

Manage `created_at` and `updated_at` explicitly inside the repository or ORM layer for cross-engine portability (PostgreSQL, SQLite, MySQL, MongoDB) and deterministic testing:

1. **Injected UTC Clock & Mandatory Repository Updates:**
   - Always generate timestamps in **UTC** from a single clock abstraction (`Clock.Now().UTC()` / `new Date().toISOString()` / `datetime.now(timezone.utc)`) rather than mixing local server timezones with DB clock defaults.
   - Ensure every repository `UPDATE` query (or ORM `@updatedAt` / hook) sets `updated_at` explicitly on every mutation, including bulk updates where ORM lifecycle hooks may be bypassed.
   - Keep `NOT NULL DEFAULT CURRENT_TIMESTAMP` at the schema level as a defensive fallback for `created_at` and `updated_at`.
2. **Optimistic Concurrency & Audit Consistency:**
   - Never let untrusted client payloads overwrite `created_at` or `updated_at` directly; treat timestamps strictly as server-controlled metadata.

<!-- checklist -->
- [ ] Every repository mutation sets UTC `updated_at` explicitly via a centralized clock or verified ORM hook (including bulk updates)
- [ ] Untrusted HTTP payloads cannot overwrite `created_at` or `updated_at` columns
