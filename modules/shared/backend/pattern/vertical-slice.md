---
id: backend/pattern/vertical-slice
domain: backend
group: pattern
title: Vertical Slice Architecture
description: Feature-centric slices co-locating endpoint, validation, handler logic, and data queries per use case to maximize locality and change velocity
order: 42
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - backend/pattern/three-layer
  - backend/pattern/clean-architecture
  - backend/pattern/ddd-tactical
---

## Internal Code Pattern: Vertical Slice Architecture

Organize code around discrete business capabilities (`features/<domain>/<use-case>/`) rather than horizontal technical buckets so changing one feature rarely ripples across unrelated files:

1. **Feature Slice Co-Location:**
   - Each slice (`create_order`, `cancel_subscription`, `list_invoices`) co-locates its input validator, request/response DTOs, command/query handler, tailored persistence query, and slice tests.
   - Separate read slices (queries returning purpose-built projections directly from the DB) from write slices (commands enforcing invariants and transaction boundaries) so read optimization never bloats write models.
2. **Avoiding Duplication vs Premature Abstraction:**
   - Share genuine domain invariants (e.g. money calculation, status transition rules) and cross-cutting pipeline middleware (auth, logging, transaction helper, validation) in a lean shared domain/platform module.
   - **Red line:** Never import one slice's internal handler or request DTO directly from another slice; extract shared domain rules into the domain core or coordinate through explicit domain events.

<!-- checklist -->
- [ ] Code is grouped by feature slice co-locating validation, handler logic, tailored queries, and tests
- [ ] Read projections stay separated from state-mutating write slices without cross-slice internal imports
- [ ] Shared invariants and cross-cutting middleware live in lean domain/platform helpers instead of copy-pasted slice code
