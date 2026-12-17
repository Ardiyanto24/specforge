---
id: bridges/protocol/graphql
domain: bridge
group: protocol
title: GraphQL
description: Schema-first GraphQL API with typed client codegen, DataLoader anti-N+1 batching, and query depth/complexity security caps
order: 32
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - bridges/protocol/rest-code-first
  - bridges/protocol/rest-contract-first
  - bridges/protocol/trpc
  - bridges/protocol/grpc-connect
---

<!-- target: frontend -->
## API Protocol: GraphQL (Frontend)

1. **Co-Located Fragments & Typed Codegen:**
   - Generate strict TypeScript operation types from `.graphql` documents (`graphql-codegen`) and co-locate data fragments with the components that consume them so views fetch only the fields they render.
   - Avoid mega-queries that pull unrelated trees in one request and handle both network errors and GraphQL `errors[]` union/field errors explicitly in UI states.

<!-- checklist -->
- [ ] GraphQL operations use generated TypeScript types and request only fields required by the view
- [ ] UI handles both HTTP transport errors and GraphQL `errors[]` / union error payloads gracefully

<!-- target: backend -->
## API Protocol: GraphQL (Backend)

1. **Schema-First Contracts & Mandatory DataLoader Batching:**
   - Treat the GraphQL SDL schema as a strict versioned contract with explicit input types, Relay-style cursor pagination (`edges`/`pageInfo`), and typed union payloads for domain errors.
   - Instantiate request-scoped **DataLoaders** for every relational field resolver so nested object lists never trigger N+1 SQL query storms.
   - Keep resolvers thin: delegate authorization and business logic to the service layer rather than embedding SQL inside field resolvers.

<!-- checklist -->
- [ ] Relational resolvers use request-scoped DataLoaders to prevent N+1 queries and delegate domain logic to services
- [ ] List fields enforce cursor pagination bounds and explicit domain error unions

<!-- target: security -->
## GraphQL Query Abuse Defense (Security)

1. **Mandatory Depth, Complexity & Introspection Controls:**
   - Enforce maximum query depth, query complexity/cost limits, and alias/batching caps on every request to prevent nested GraphQL DoS attacks.
   - Disable schema introspection and interactive GraphQL playgrounds in production, and enforce authorization checks per field/object (not only at the root query).

<!-- checklist -->
- [ ] GraphQL server enforces query depth, complexity cost, and alias/batching limits against DoS
- [ ] Production disables introspection/playground and enforces per-field/per-resource authorization
