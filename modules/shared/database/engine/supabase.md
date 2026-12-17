---
id: database/engine/supabase
domain: database
group: engine
title: Supabase (Managed PostgreSQL + BaaS)
description: Supabase-hosted PostgreSQL with strict RLS default-deny policies, server-only service_role key isolation, Supavisor pooling, and CLI-versioned migrations
order: 24
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - db:postgres
  - db:sql
conflicts:
  - database/engine/postgres-vps
  - database/engine/postgres-managed
  - database/engine/sqlite-local
  - database/engine/turso-libsql
  - database/engine/mysql-mariadb
  - database/engine/mongodb
---

## Database Engine: Supabase (Managed PostgreSQL)

Use **Supabase** safely by treating every table exposed through PostgREST as internet-reachable unless locked down at the PostgreSQL layer:

1. **Key Separation & Mandatory RLS on Public Tables:**
   - **Red line:** **Never** expose `SUPABASE_SERVICE_ROLE_KEY` in client bundles, `NEXT_PUBLIC_*` / `VITE_*` variables, or browser requests; restrict `service_role` strictly to trusted server/edge handlers.
   - Enable `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` on **every** table in the `public` schema with explicit, narrow `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies. Never leave a `public` table with RLS disabled, because the `anon` key is public by design.
   - Keep internal backend-only tables inside a non-exposed private schema (`private` or `app_internal`) outside PostgREST's exposed schema list.
2. **CLI-Versioned Migrations & Pooled vs Direct URLs:**
   - Author and apply all schema and RLS policy changes through versioned migration files (`supabase/migrations/` or the project's SQL migration runner) rather than clicking edits directly in the production Studio dashboard.
   - Use Supavisor transaction-mode pooler URLs for serverless/edge runtime traffic and the direct connection URL for migrations.

<!-- level: L3+ -->
3. **RLS Performance & Policy Verification (L3+):**
   - Index every column referenced in RLS predicates (`user_id`, `tenant_id`, membership lookup tables) and wrap `auth.uid()` calls in `(select auth.uid())` initPlans to avoid per-row function re-evaluation.
   - Write automated integration tests exercising RLS policies as both authorized and unauthorized JWT identities (`anon`, `authenticated` user A vs user B).
<!-- /level -->

<!-- checklist -->
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is never exposed to browser clients and every table in `public` has RLS enabled with explicit policies
- [ ] All schema and RLS policy changes are committed as versioned migrations rather than ad-hoc production dashboard edits
<!-- level: L3+ -->
- [ ] RLS filter columns are indexed, `auth.uid()` policies avoid per-row re-evaluation, and automated tests verify unauthorized access is denied
<!-- /level -->
