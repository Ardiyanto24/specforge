---
id: bridges/protocol/grpc-connect
domain: bridge
group: protocol
title: gRPC / ConnectRPC (Protobuf)
description: Protobuf-first binary/JSON RPC via ConnectRPC or gRPC with Buf linting, backward-compatible field numbering, and deadline propagation
order: 34
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - bridges/protocol/rest-code-first
  - bridges/protocol/rest-contract-first
  - bridges/protocol/graphql
  - bridges/protocol/trpc
---

<!-- target: frontend -->
## API Protocol: ConnectRPC / gRPC-Web (Frontend)

1. **Generated Protobuf Clients & Connect Transport:**
   - Consume generated TypeScript/Protobuf clients (`@connectrpc/connect` / `@bufbuild/protobuf`) from the shared `.proto` schema; never hand-craft binary framing or duplicate message types.
   - Set explicit per-call `timeoutMs` / `AbortSignal` deadlines and map canonical gRPC/Connect status codes (`InvalidArgument`, `Unauthenticated`, `PermissionDenied`, `NotFound`, `AlreadyExists`) to friendly UI copy.

<!-- checklist -->
- [ ] Frontend uses generated Protobuf/Connect clients with explicit call deadlines and `AbortSignal`
- [ ] Canonical gRPC/Connect status codes map cleanly to user-facing states without exposing raw internal error messages

<!-- target: backend -->
## API Protocol: gRPC / ConnectRPC (Backend)

1. **Protobuf Evolution Rules & Buf CI Checks:**
   - Treat `.proto` files as immutable wire contracts: **never** reuse removed field numbers or change existing field wire types; mark retired numbers/names with `reserved`.
   - Enforce `buf lint` and `buf breaking` checks in CI before merging any `.proto` change.
2. **Interceptors, Deadlines & Error Mapping:**
   - Propagate request context deadlines (`context.Context` / `AbortSignal`), correlation metadata (`x-request-id`, `traceparent`), and structured auth/validation interceptors uniformly across all RPC services.

<!-- checklist -->
- [ ] `.proto` definitions pass `buf lint` and `buf breaking` in CI and reserve retired field numbers
- [ ] Server RPC handlers honor caller deadlines, propagate correlation metadata, and map domain errors to canonical status codes
