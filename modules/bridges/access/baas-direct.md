---
id: bridges/access/baas-direct
domain: bridge
group: access
title: BaaS Direct SDK (Supabase / Firebase)
description: Frontend queries managed BaaS services directly using publishable anon keys backed by strict database RLS and storage policies
order: 23
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/access/direct-api
  - bridges/access/bff
  - bridges/access/reverse-proxy
  - bridges/access/api-gateway
---

<!-- target: frontend -->
## Network Access Path: BaaS Direct SDK (Frontend)

1. **Publishable Anon Key Only in Client Code:**
   - Initialize the browser BaaS client exclusively with the public publishable/anon key. **Never** import or expose `SERVICE_ROLE_KEY`, admin credentials, or secret webhook keys in client code or `NEXT_PUBLIC_*`/`VITE_*` variables.
2. **Encapsulated Data Access Layer:**
   - Wrap all BaaS SDK table queries, RPC calls, and storage calls inside dedicated domain repository helpers (`src/lib/data/*`) with Zod response parsing rather than scattering raw SDK queries inside UI components.
   - Route privileged admin operations, payment webhooks, or third-party secret calls strictly through server-side Edge Functions / Route Handlers.

<!-- checklist -->
- [ ] Browser code uses only the publishable/anon key (zero `SERVICE_ROLE_KEY` or admin secrets exposed to clients)
- [ ] BaaS queries and mutations are encapsulated in dedicated data modules with Zod validation, and privileged actions run server-side

<!-- target: database -->
## BaaS Direct Database Policy Enforcement (Database)

1. **Mandatory Row-Level Security (RLS) on Every Client-Accessible Table:**
   - Enable RLS (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) on **every** table exposed to the BaaS public API schema before shipping any feature.
   - Define explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies tied to `auth.uid()` (and tenant/role claims when applicable), using `WITH CHECK` on writes to prevent cross-user ownership spoofing.
   - Revoke overly broad grants on internal/audit tables and expose multi-step atomic mutations via audited `SECURITY DEFINER` RPC functions with explicit `SET search_path = public, pg_temp`.

<!-- checklist -->
- [ ] Every client-accessible BaaS table has RLS enabled with explicit `SELECT`/`INSERT`/`UPDATE`/`DELETE` + `WITH CHECK` policies
- [ ] Internal tables are excluded from direct client access and multi-step atomic writes use hardened RPC functions

<!-- target: security -->
## BaaS Direct Security Verification (Security)

1. **Treat Browser Requests as Fully Untrusted:**
   - Assume any attacker can copy the anon key and call BaaS REST/Realtime/Storage APIs directly using `curl` with arbitrary payloads.
   - Enforce bucket-level storage policies (MIME/size limits, per-user path prefixes), disable public bucket listing where private assets live, and test unauthorized cross-user reads/writes explicitly.

<!-- checklist -->
- [ ] Storage buckets enforce path-scoped access policies and MIME/size constraints against direct API abuse
- [ ] Negative authorization tests verify that one authenticated user cannot read or mutate another user's rows via direct BaaS calls
