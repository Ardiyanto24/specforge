# Changelog

All notable changes to `specforge` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-17

### Added

- **Unified multi-discipline CLI engine (`specforge`):** 8 commands (`start`, `kickoff`, `form`, `init`, `update`, `reconfigure`, `list`, `validate`) bundled as a zero-install ESM CLI (`cli/dist/index.js`) for Node.js `>= 20`.
- **Single-file leveling (`L1` to `L4`) and cherry-pick engine:** Frontmatter level bounds (`min_level`/`max_level`), fence-safe inline depth blocks (`<!-- level: L2+ -->`, `L3+`, `L4`, ranges), declarative capability bundles (`capabilities.yaml`), and a non-blocking `>= 3` cherry-pick upgrade warning guardrail.
- **Stacked shared guide compiler:** Compiles universal domains (`git`, `ops`, `security`, `observability`) from `_core.md` + strictly non-redundant `discipline/<id>.md` deltas + selected option modules + a single deduplicated validation checklist.
- **Educational discovery and `.playbook/` workspace layout:** `DISCOVERY_GUIDE.md` with full `interview-me` rules and plain-language *"why this decision matters"* guidance, profile-filtered `SPEC_CHECKLIST.md` and `PLAYBOOK_FORM.md`, `.playbook/profile.yaml`, `.playbook/manifest.json`, thin root `AGENTS.md`, and non-destructive `update` and `reconfigure` level upgrades (including `docs/adr/` scaffolding at `L4`).
- **Full bilingual UX (`--lang en|id`, default `en`):** English and Indonesian CLI prompts, warnings, discovery/checklist/form outputs, 20 paired SPEC templates (`en/` and `id/`), `AGENTS.md` AI language rules, interactive Web Form, and `README.md` / `README.id.md`, paired with canonical English technical modules.
- **Complete Web Development catalog (`disciplines/web/` + `modules/`):** 222 modular engineering guides across Frontend (37), Cross-Domain Bridges (29), Backend (31 across Go, Node.js TS, Python FastAPI, Rust Axum), Database (59 across 7 engines and 14 data-access layers), Security (21), Observability (16), Git (11), and Ops (18), plus 9 official Web cherry-picks and 6 L1-L4 presets.
- **Standalone offline Web Form (`docs/index.html`):** Zero-dependency, accessible, responsive configurator with discipline/L1-L4 selector, cherry-pick toggles + live `>= 3` warning, real-time compatibility checks, 6 preset quick-loaders, `EN | ID` toggle, dark/light themes, and `.playbook/profile.yaml` / `PLAYBOOK_FORM.md` / CLI command exports.
- **Automated verification and CI:** 15 Vitest suites (101 tests) covering schemas, fence-safe parser, catalog matrix (§2.C), all 9 cherry-picks, all 6 presets E2E, Web Form behavior, and bundled CLI E2E, enforced by `.github/workflows/ci.yml` with artifact drift checks.
