---
id: bridges/conventions/_core
domain: bridge
group: _core
title: Bridge Conventions Core
description: Shared cross-domain API contracts for error envelopes (RFC 9457 application/problem+json), bounded pagination, and request correlation
order: 15
disciplines:
  - shared
min_level: L1
max_level: L4
---

<!-- target: frontend -->
## Shared API Conventions (Frontend)

1. **Centralized API Client & Predictable Error Mapping:**
   - Route all HTTP/API calls through a single typed client wrapper that enforces explicit timeouts (`AbortController`), parses structured error responses, and maps stable machine error codes to clear human-readable UI copy.
   - **Never** display raw server stack traces, SQL errors, or internal exception details directly to end users.
2. **Bounded Pagination Handling:**
   - Never fetch unbounded full-table lists into browser memory; consume paginated responses explicitly and reflect page/cursor/filter state cleanly in UI navigation.

<!-- level: L3+ -->
3. **RFC 9457 `application/problem+json` & Cursor/Offset Pagination:**
   - Parse `Content-Type: application/problem+json` responses (`type`, `title`, `status`, `code`, `request_id`, and `errors[]` for field validation) in the central API client.
   - Map stable `<domain>.<reason>` codes to user copy and surface `request_id` only in support/error banners when helpful for incident lookup.
   - Use **Cursor Pagination** (`?limit=&cursor=` -> `{ items, next_cursor }`) for feeds/large tables and **Offset Pagination** (`?page=&limit=` -> `{ items, page, limit, total }`) only for bounded admin tables requiring page jumps.
<!-- /level -->

<!-- checklist -->
- [ ] All API requests pass through a centralized typed client wrapper with explicit timeouts and safe error-code mapping
- [ ] List views consume bounded paginated responses rather than unbounded full-collection fetches
<!-- level: L3+ -->
- [ ] Central API client parses RFC 9457 `application/problem+json` (`code`, `request_id`, field `errors`) and supports Cursor/Offset pagination per endpoint contract
<!-- /level -->

<!-- target: backend -->
## Shared API Conventions (Backend)

1. **Consistent Error Responses & Zero Internal Leakage:**
   - Return structured JSON errors on all `4xx`/`5xx` responses with stable machine-readable error codes so clients do not parse prose strings.
   - On `5xx` failures, return a safe generic error message to callers while logging full diagnostic details server-side.
2. **Mandatory Bounded Pagination:**
   - Every collection endpoint must enforce a default `limit` and strict maximum `max_limit` (e.g. 100) with deterministic `ORDER BY` tie-breakers (e.g. `created_at DESC, id DESC`); never return an unbounded table scan.

<!-- level: L3+ -->
3. **RFC 9457 `application/problem+json` & Cursor/Offset Contract:**
   - Emit `Content-Type: application/problem+json` on all `4xx`/`5xx` API errors:
     ```json
     {
       "type": "https://api.example.com/problems/validation-failed",
       "title": "Input validation failed",
       "status": 422,
       "code": "validation.failed",
       "request_id": "req_019...",
       "errors": [
         { "field": "email", "message": "Invalid email format" }
       ]
     }
     ```
   - Use opaque base64url **Cursor Pagination** (`next_cursor`) on hot/large collections to avoid deep `OFFSET` degradation, and reserve **Offset Pagination** (`page`, `limit`, `total`) for bounded operational tables.
<!-- /level -->

<!-- checklist -->
- [ ] All collection endpoints enforce default and maximum `limit` bounds with deterministic `ORDER BY` tie-breakers
- [ ] All `4xx`/`5xx` responses use structured error codes and hide internal SQL/stack details on `5xx`
<!-- level: L3+ -->
- [ ] Error responses conform to RFC 9457 `application/problem+json` with stable `<domain>.<reason>` codes and `request_id`
<!-- /level -->
