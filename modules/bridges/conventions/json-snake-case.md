---
id: bridges/conventions/json-snake-case
domain: bridge
group: conventions
title: JSON Casing - snake_case
description: Uniform snake_case wire format for JSON payloads and query params with clean boundary mapping into frontend TypeScript models
order: 60
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/conventions/json-camel-case
---

<!-- target: frontend -->
## JSON Wire Convention: `snake_case` (Frontend)

1. **Boundary Translation or Consistent DTO Typing:**
   - Treat the API wire contract as strictly `snake_case` (`created_at`, `order_id`, `next_cursor`) across request JSON bodies, response JSON payloads, and URL query parameters (`sort_by`, `page_size`).
   - Either keep generated wire DTOs clearly separated from camelCase UI view-models via explicit mapper functions in `src/lib/api/` or consume generated DTO types consistently; **never** mix `snake_case` and `camelCase` unpredictably within the same API payload.

<!-- checklist -->
- [ ] All outgoing JSON bodies and query parameters use consistent `snake_case` keys matching the API contract
- [ ] Wire DTOs and internal UI view-models stay cleanly separated with zero ad-hoc mixed casing

<!-- target: backend -->
## JSON Wire Convention: `snake_case` (Backend)

1. **Uniform Serialization Tags & Error Field Names:**
   - Annotate all Request/Response DTO structs/models to serialize and deserialize strictly in `snake_case` (`json:"created_at"`, Pydantic alias/config, or serde `rename_all = "snake_case"`).
   - Ensure validation error `field` names in `application/problem+json` match the exact `snake_case` wire field names sent by the client so frontend form error mapping (`setError`) works automatically.

<!-- checklist -->
- [ ] All backend Request/Response DTOs and query parameters serialize strictly as `snake_case`
- [ ] Validation error `errors[].field` identifiers match the exact `snake_case` wire keys
