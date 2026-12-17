# ADR-004: `.playbook/` Target Workspace Layout, Web 8 SPEC + 7 GUIDE Model, and Non-Destructive Level Upgrades

## Status
Proposed

## Date
2026-12-17

## Context
In earlier playbooks (`dev-playbook` and `data-playbook`), workflow artifacts (`SPEC_CHECKLIST.md`, `PLAYBOOK_FORM.md`, `.guides.json`) were placed directly in the target project's root directory, cluttering the repository root alongside application config files. Additionally, `WORKFLOW_UNIFIED_PLAYBOOK.md` introduced a progressive 4-stage funnel (`start` → Discovery → `kickoff` → `init` → `update`/`reconfigure`) and raised two operational questions:
1. Where workflow state and discovery/kickoff artifacts should live in target projects.
2. How `specforge reconfigure` should safely handle **level upgrades** (e.g., Web L2 with 1 unified `docs/spec/PROJECT_SPEC.md` upgrading to Web L3 with 8 domain-paired `SPEC` files) without destroying human-authored specifications or custom `AGENTS.md` overrides.

## Decision
Standardize target project layout, proportional Web `SPEC`/`GUIDE` output, and non-destructive upgrade semantics:

1. **Dedicated `.playbook/` Workspace Directory:**
   - Target projects keep only **one thin routing file** at root: `AGENTS.md`.
   - All playbook workflow and state artifacts live cleanly inside `.playbook/`:
     - `.playbook/DISCOVERY_GUIDE.md` — written by `specforge start`
     - `.playbook/profile.yaml` — written after Discovery Stages 1–2 (schema v1: `lang`, `project_name`, `summary`, `disciplines.<id>.{level,mode,exposure,cherry_picks}`, `out_dir`, `spec_dir`)
     - `.playbook/SPEC_CHECKLIST.md` — written by `specforge kickoff` (filtered to active profile)
     - `.playbook/PLAYBOOK_FORM.md` — written by `specforge kickoff` (filtered to active profile)
     - `.playbook/manifest.json` — written by `specforge init` / `update` / `reconfigure` (replacing legacy root `.guides.json`)
2. **Proportional Web Document Structure Across L1–L4:**
   - **L1 (Static):** 1 `docs/spec/PROJECT_BRIEF.md` + 2 guides (`FRONTEND_GUIDE.md` incl. static deploy section, `GIT_GUIDE.md`).
   - **L2 (Lite MVP):** 1 unified `docs/spec/PROJECT_SPEC.md` + 2–5 conditional guides (`FRONTEND`, `GIT`, plus conditional `BACKEND`, `DATABASE`, `OPS`).
   - **L3 (Commercial Production):** **8 SPEC + 7 GUIDE** — `PROJECT_SPEC.md`, `FEATURE_SPEC.md`, plus 6 1-to-1 domain pairs (`FRONTEND`, `BACKEND` [conditional on non-pure-BaaS], `DATABASE`, `SECURITY`, `OBSERVABILITY`, `OPS`); only `GIT_GUIDE.md` has no SPEC.
   - **L4 (Enterprise / Regulated):** Full L3 structure **plus** mandatory `docs/adr/` directory scaffolded for architectural decision records.
3. **Non-Destructive `update` & `reconfigure` Level Upgrade Protocol:**
   - `specforge update` recompiles `docs/guide/*_GUIDE.md` and refreshes `.playbook/manifest.json` from the latest catalog; never touches `AGENTS.md` or `docs/spec/`.
   - `specforge reconfigure` (including `--level L3` upgrades or `--cherry-pick` changes):
     1. Updates `.playbook/profile.yaml` with the new level/cherry-picks/domains.
     2. Regenerates `.playbook/SPEC_CHECKLIST.md` and `.playbook/PLAYBOOK_FORM.md` filtered to the upgraded profile.
     3. Scaffolds any **newly required** `docs/spec/*_SPEC.md` files (and `docs/adr/` at L4) **without ever overwriting** existing files in `docs/spec/` (preserving an L2 `PROJECT_SPEC.md` intact while adding L3 domain specs alongside a clear migration note).
     4. Recompiles `docs/guide/*_GUIDE.md` and updates `.playbook/manifest.json`.
     5. Leaves `AGENTS.md` untouched by default (printing a reminder of new SPEC/GUIDE rows to add, or regenerating only when `--force-agents` is explicitly passed).

## Alternatives Considered

### Root-Level Playbook Files (`.guides.json`, `PLAYBOOK_FORM.md`, `DISCOVERY_GUIDE.md` at Root)
- **Pros:** Matches legacy `dev-playbook` / `data-playbook` behavior.
- **Cons:** Pollutes target repository root with 5+ playbook workflow files that obscure actual application source code.
- **Rejected:** `.playbook/` cleanly separates workflow machinery from project source while keeping `AGENTS.md` discoverable at root.

### Automatic Overwriting / Auto-Splitting of `PROJECT_SPEC.md` on Level Upgrade
- **Pros:** Attempts automated migration from L2 unified spec to L3 split specs.
- **Cons:** High risk of silently destroying or misplacing human-written business decisions during deterministic CLI execution.
- **Rejected:** Non-destructive scaffolding of missing templates plus explicit migration guidance guarantees zero data loss and lets the AI + human migrate decisions deliberately.

## Consequences
- **Positive:** Target projects stay clean, auditable, and strictly non-destructive across the full L1 → L2 → L3 → L4 lifecycle.
- **Positive:** Clear 1-to-1 SPEC↔GUIDE separation in L3–L4 enforces "SPEC = WHAT & WHY" vs "GUIDE = HOW" without forcing L1/L2 projects to maintain 8 documents.
- **Trade-off:** CLI commands (`kickoff`, `init`, `update`, `reconfigure`) default to reading/writing under `.playbook/` (with explicit `--config` / `--profile` override flags supported for flexibility).
