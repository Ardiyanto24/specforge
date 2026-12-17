---
id: bridges/protocol/trpc
domain: bridge
group: protocol
title: tRPC (End-to-End TypeScript RPC)
description: Zero-codegen end-to-end type-safe RPC between TypeScript frontend and Node.js backend using Zod-validated procedures
order: 33
disciplines:
  - web
min_level: L2
max_level: L4
requires:
  - lang:node
conflicts:
  - bridges/protocol/rest-code-first
  - bridges/protocol/rest-contract-first
  - bridges/protocol/graphql
  - bridges/protocol/grpc-connect
---

<!-- target: frontend -->
## API Protocol: tRPC (Frontend)

1. **Type-Only Router Import & Centralized Client:**
   - Import **only** `import type { AppRouter } from ...` in frontend code; **never** import server router runtime values, DB clients, or backend modules into client bundles.
   - Use the tRPC React Query integration (`trpc.<router>.<proc>.useQuery` / `useMutation`) with narrow invalidation via `trpc.useUtils()` and map `TRPCClientError` codes (`UNAUTHORIZED`, `FORBIDDEN`, `BAD_REQUEST`, `CONFLICT`) to clear user copy.

<!-- checklist -->
- [ ] Frontend imports `AppRouter` strictly as `import type` with zero backend runtime code leaked into browser bundles
- [ ] `TRPCClientError` codes map cleanly to friendly UI states and mutations invalidate narrow procedure cache keys

<!-- target: backend -->
## API Protocol: tRPC (Backend)

1. **Strict Procedure Boundaries & Zod Validation:**
   - Partition routers by domain (`ordersRouter`, `usersRouter`) and enforce explicit procedure builders (`publicProcedure`, `protectedProcedure`, `adminProcedure`) so unauthenticated access is impossible by accident.
   - Validate every procedure input with `.input(zodSchema)` and return explicit DTO shapes (never return raw Prisma/Drizzle rows containing sensitive columns).
   - Map domain errors into standard `TRPCError` codes + structured error formatter metadata (including `request_id` and Zod field errors) without leaking internal stack traces in production.

<!-- checklist -->
- [ ] Every tRPC procedure uses explicit auth middleware (`publicProcedure`/`protectedProcedure`) and `.input(zodSchema)` validation
- [ ] Procedures return explicit DTOs and format `TRPCError` cleanly without leaking internal stack traces
