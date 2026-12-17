# ADR-002: Single-File Leveling (L1–L4) and Declarative Cherry-Pick Engine

## Status
Accepted

## Date
2026-12-17

## Context
Earlier playbooks (`dev-playbook`) implicitly assumed a commercial-grade production stack (strict architecture layers, contract-first APIs, full RBAC, production monitoring). When applied to simple static sites or early MVPs, the compiled guides caused severe over-engineering and unnecessary complexity.

To prevent both over-engineering on small projects and under-engineering on regulated platforms, `specforge` adopts binding feature-based leveling (**L1–L4**) per discipline, plus a middle-ground **cherry-pick** mechanism when a project sits between two levels (e.g., an L2 MVP that needs real payment webhooks from L3, or an L3 SaaS needing multi-tenant RLS from L4).

Naively duplicating module files per level (`nextjs-l1.md`, `nextjs-l2.md`, `nextjs-l3.md`, `nextjs-l4.md`) across ~200+ modules and 6 future disciplines would cause an unmaintainable file explosion (1,000+ files with massive duplication).

## Decision
Adopt a **Single-File Leveling + Declarative Cherry-Pick** architecture:

1. **1 Module = 1 Markdown File (`min_level` / `max_level` Frontmatter):**
   - Every module file declares:
     ```yaml
     disciplines: [web]    # or [shared] / [web, mobile]
     min_level: L1         # L1 | L2 | L3 | L4
     max_level: L4         # optional, defaults to L4
     ```
   - `kickoff`, `SPEC_CHECKLIST.md`, `PLAYBOOK_FORM.md`, and the Web Form automatically hide modules whose `min_level` exceeds the project's active Base Level unless explicitly unlocked by a cherry-pick.
2. **Fence-Safe Inline Depth Directives (`<!-- level: ... -->`):**
   - Within `_core.md` and option modules, deeper rules are wrapped in explicit HTML comment markers:
     - `<!-- level: L2+ -->` ... `<!-- /level -->`
     - `<!-- level: L3+ -->` ... `<!-- /level -->`
     - `<!-- level: L4 -->` ... `<!-- /level -->`
     - `<!-- level: L1..L2 -->` ... `<!-- /level -->` (inclusive range bounds)
   - The parser tracks Markdown code fences (```` ``` ```` / `~~~`) so directive-like text inside code samples is never misinterpreted.
   - At compile time, only blocks satisfied by the effective target level (Base Level, or elevated level for cherry-picked modules) are emitted — keeping L1 guides thin (zero bloat) while allowing seamless level upgrades via `specforge reconfigure` from the exact same source files.
3. **Declarative Cherry-Pick Bundles (`disciplines/<id>/capabilities.yaml`):**
   - Cross-level capabilities are declared as named bundles (9 official bundles for Web: `baas-form-persistence`, `payment-webhook-integrity`, `security-hardening-pack`, `observability-pack`, `background-jobs-queue`, `multi-tenant-isolation`, `audit-compliance-pack`, `high-availability-db`, `multi-app-monorepo`).
   - Each bundle declares `from_level`, `allowed_base_levels`, unlocked `domains`, unlocked/auto-selected `modules`, and human-readable `en`/`id` descriptions + rationale.
4. **Over-Patchwork Guardrail (`>= 3` Cherry-Picks):**
   - Selecting **3 or more cherry-picks** sourced from `L(n+1)` triggers a **soft warning** (non-blocking in CLI, `PLAYBOOK_FORM.md`, and Web Form) recommending an upgrade to Base Level `L(n+1)` to avoid patchwork architecture.

## Alternatives Considered

### Separate Module Files per Level (`modules/l1/...`, `modules/l2/...`)
- **Pros:** Trivial compiler without inline block parsing.
- **Cons:** 3×–4× file explosion; fixing a shared rule requires editing up to four copies; severe drift risk across disciplines.
- **Rejected:** Directly violates the anti-file-explosion constraint in `ARSITEKTUR_SPECFORGE.md` §2.

### Strict Level Tiers Without Cherry-Pick
- **Pros:** Simpler resolver and UI.
- **Cons:** Forces real-world projects with one higher-tier requirement (such as L2 MVP + payment webhooks, or L3 solo B2B SaaS + RLS) to either accept full L3/L4 ceremony or bypass the playbook.
- **Rejected:** Fails to model real-world project boundaries cleanly.

## Consequences
- **Positive:** Zero file explosion — 222 module files serve all 4 Web levels L1–L4, and upgrading a project's level automatically unlocks deeper sections in existing modules.
- **Positive:** Cherry-pick dependencies remain explicit, validated by `pnpm validate`, and discoverable in CLI and Web Form.
- **Trade-off:** The parser and validator must verify balanced, non-nested (or cleanly bounded) `<!-- level: ... -->` directives and ensure every `capabilities.yaml` reference resolves to valid module/domain IDs.
