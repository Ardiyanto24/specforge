---
id: bridges/conventions/json-camel-case
domain: bridge
group: conventions
title: JSON Casing - camelCase
description: Uniform camelCase wire format across JSON payloads and query parameters aligning naturally with TypeScript/JavaScript DTOs
order: 61
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/conventions/json-snake-case
---

<!-- target: frontend -->
## JSON Wire Convention: `camelCase` (Frontend)

1. **Consistent `camelCase` Wire Payloads & Queries:**
   - Send and parse all JSON bodies, response objects, and query parameters in strict `camelCase` (`createdAt`, `orderId`, `nextCursor`, `pageSize`).
   - Do not introduce ad-hoc `snake_case` keys into request payloads or manual casing converters on top of already-`camelCase` APIs.

<!-- checklist -->
- [ ] All JSON request/response DTOs and query parameters follow consistent `camelCase` naming
- [ ] No redundant runtime key-renaming interceptors or mixed `snake_case` keys exist in API payloads

<!-- target: backend -->
## JSON Wire Convention: `camelCase` (Backend)

1. **Explicit `camelCase` Serialization Across Languages:**
   - Configure explicit `camelCase` JSON serialization on all API DTOs (`json:"createdAt"`, Pydantic `alias_generator=to_camel`, Rust `#[serde(rename_all = "camelCase")]`, or native TS objects) while keeping SQL database column names in idiomatic `snake_case`.
   - Emit `camelCase` field names inside `422` validation error payloads (`errors[].field`) matching the exact keys sent by the client.

<!-- checklist -->
- [ ] All backend API DTOs serialize strictly as `camelCase` while keeping internal SQL column naming idiomatic
- [ ] Validation error `errors[].field` keys match the exact `camelCase` request payload keys
