# ADR-001: Unified Multi-Discipline Repository Architecture and Stacked Shared Guides

## Status
Accepted

## Date
2026-12-17

## Context
Previously, playbooks for AI coding agents were split across separate repositories (`dev-playbook` v1.2.0 for Web Development and `data-playbook` v1.1.0 for Data Engineering). This created two structural problems:
- **Engine duplication:** Every new engineering discipline (Mobile, Data Science, ML Engineering, AI Engineering) required duplicating the CLI parser, resolver, compiler, form generator, web form, tests, and CI workflows.
- **Cross-discipline conflict on hybrid projects:** Real-world products often combine disciplines in one repository (e.g., Web + Mobile sharing a Backend/Database, or Web + Data Engineering). Separate playbooks generated conflicting `GIT_GUIDE.md`, `OPS_GUIDE.md`, `BACKEND_GUIDE.md`, or `DATABASE_GUIDE.md` files.

At the same time, AI coding agents suffer from *multi-hop context drop-off*: when rules for one domain are split across multiple files (e.g., `AGENTS.md` → `GIT_GUIDE.md` → `GIT_GUIDE_WEB.md`), agents routinely forget to open secondary files.

## Decision
Build **`specforge`** as a single unified multi-discipline repository with a **3-layer modular catalog** and **stacked shared guide compilation**:

1. **Declarative Discipline Registry (`disciplines/<id>/`):** Each discipline declares its binding level definitions (`discipline.yaml`), cherry-pick bundles (`capabilities.yaml`), SPEC templates (`templates/spec/`), and presets (`presets/`). Version `1.0.0` ships complete **Web Development (`disciplines/web/`)**, while the engine supports adding future disciplines (`mobile`, `data`, `ds`, `ml`, `ai`) without changing core CLI mechanics.
2. **3-Layer Catalog Layout (`modules/`):**
   - `modules/shared/<domain>/` — cross-discipline foundations (`backend`, `database`, `security`, `observability`, `git`, `ops`).
   - `modules/<discipline>/<domain>/` — discipline-specific tracks (starting with `modules/web/frontend/`).
   - `modules/bridges/` — intra-domain and cross-discipline integration contracts (`access`, `protocol`, `realtime`, `auth`, `conventions`, `web/*`).
3. **Stacked Shared Guides (Modular in Source, Single File in Output):**
   - Universal domains (`git`, `ops`, and cross-discipline `security` / `observability`) store universal rules in `modules/shared/<domain>/_core.md` and discipline-specific rules in `modules/shared/<domain>/discipline/<name>.md`.
   - At compile time, `specforge` emits **one stacked file** per active domain (`GIT_GUIDE.md`, `OPS_GUIDE.md`, etc.) ordered strictly as:
     1. Core universal rules
     2. Strictly non-redundant discipline delta(s) for each active discipline
     3. Selected domain option modules
     4. Deduplicated merged validation checklist
   - **Strictly Delta Authoring Rule:** Discipline delta files MUST NOT restate Core rules.

## Alternatives Considered

### Separate Playbook Repositories per Discipline
- **Pros:** Smaller individual repos; independent release cycles per discipline.
- **Cons:** Duplicates CLI engine and CI infrastructure 6×; cannot resolve cross-discipline compatibility or compile unified `GIT_GUIDE.md` / `OPS_GUIDE.md` for hybrid projects.
- **Rejected:** Violates the core requirement to support both single-discipline and multi-discipline hybrid repositories from one consistent tool.

### Multi-File Split Output (`GIT_GUIDE.md` + `GIT_GUIDE_WEB.md`)
- **Pros:** Trivially maps source files 1:1 to output files without compiler stacking logic.
- **Cons:** Increases multi-hop drop-off in AI coding agents and clutters `AGENTS.md` routing tables as disciplines combine.
- **Rejected:** Single stacked output files keep agent routing reliable while preserving modular maintainability in the source repository.

## Consequences
- **Positive:** One CLI engine (`specforge`), one validation suite, and one interactive Web Form serve all current and future disciplines.
- **Positive:** Hybrid projects get conflict-free shared `BACKEND`, `DATABASE`, `SECURITY`, `OBSERVABILITY`, `GIT`, and `OPS` guides with zero multi-hop drop-off.
- **Trade-off:** Catalog validation must enforce discipline scoping (`disciplines` frontmatter), stacked delta ordering, and zero duplicate rules between `_core.md` and `discipline/<name>.md`.
- **Trade-off:** Future Wave 1 (`mobile`, `data`) and Wave 2 (`ds`, `ml`, `ai`) disciplines must conform to the `disciplines/<id>/` registry contract established in v1.0.0.
