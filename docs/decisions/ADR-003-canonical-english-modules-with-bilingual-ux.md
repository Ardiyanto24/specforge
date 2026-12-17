# ADR-003: Canonical English Technical Modules with Full EN/ID User Experience

## Status
Proposed

## Date
2026-12-17

## Context
`specforge` is an open-source project with a dual mission:
1. Reach the global developer community with **English (`en`) as the default language**.
2. Provide first-class **Indonesian (`id`) support** so Indonesian vibe coders, junior/mid engineers, and teams can run discovery interviews, understand *why* architectural decisions matter in plain language, and author clear project `SPEC` documents in Indonesian.

During planning, a key architectural trade-off surfaced (`ARSITEKTUR_SPECFORGE.md` §1): whether the ~220+ modular technical execution rule files under `modules/**/*.md` should also be fully translated into Indonesian (doubling the catalog to ~440+ markdown files) or kept in canonical English.

## Decision
Keep **`modules/**/*.md` in canonical English (`en`) only**, while delivering **full `en` (default) + `id` (Indonesian) support** across every human-facing surface and AI conversation rule:

1. **Canonical English (`en`) Technical Rules (`modules/**/*.md`):**
   - All module rule bodies, checklists, and frontmatter technical metadata are authored once in English (`1 module = 1 file`).
   - Compiled `docs/guide/*_GUIDE.md` files use localized top-level header chrome/labels matching `lang` while embedding the canonical English technical rules for maximum AI coding agent compliance and zero EN/ID rule drift.
2. **Full Bilingual (`en` default | `id`) Human-Facing Surfaces (`--lang en|id` & `profile.yaml: lang`):**
   - Documentation: `README.md` (`en`) + `README.id.md` (`id`).
   - CLI: all prompts, help text, warnings (including `>= 3` cherry-pick guardrail), validation summaries, and interactive wizard messages.
   - Workflow artifacts: `DISCOVERY_GUIDE.md` (with `interview-me` rules & plain-language "why this matters" instructions), `SPEC_CHECKLIST.md`, `PLAYBOOK_FORM.md`, and all L1–L4 `SPEC` templates (`disciplines/web/templates/spec/{en,id}/`).
   - Interactive Web Form (`docs/index.html`): live `EN | ID` language switcher for all UI copy, level definitions, cherry-pick cards, and generated command previews.
   - `AGENTS.md`: explicit language directive instructing the AI coding agent to converse with the human and author `docs/spec/*` in the configured project language (`en` or `id`) while executing the technical rules in `docs/guide/*_GUIDE.md`.

## Alternatives Considered

### Full EN + ID Translation of All `modules/**/*.md`
- **Pros:** Compiled `docs/guide/*_GUIDE.md` files read 100% in Indonesian when `lang: id` is selected.
- **Cons:** Doubles catalog maintenance to ~440+ files for Web alone (and 1,000+ files once Mobile, Data, DS/ML/AI are added); creates chronic rule drift where an engineering rule update in EN lags behind ID; slows open-source contributions.
- **Rejected:** Explicitly confirmed by project owner during pre-planning review; maintenance cost and drift risk outweigh the marginal benefit since `docs/guide/` is primarily an AI execution contract while `docs/spec/` and discovery are human-facing.

### English-Only Everywhere
- **Pros:** Lowest implementation complexity.
- **Cons:** Excludes Indonesian learners and teams from the educational discovery and plain-language "why this matters" mission.
- **Rejected:** Directly conflicts with `specforge`'s open-source educational mission.

## Consequences
- **Positive:** Preserves `1 module = 1 file` discipline across all future tracks with zero EN/ID technical rule divergence.
- **Positive:** AI coding agents execute English engineering constraints with highest fidelity while conversing and writing `docs/spec/` naturally in either English or Indonesian.
- **Trade-off:** CLI i18n dictionary (`cli/src/core/i18n.ts`), SPEC templates (`en/` and `id/`), and Web Form translations must be kept in sync and tested in CI for both `en` and `id`.
