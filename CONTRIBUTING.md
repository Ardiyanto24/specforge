# Contributing to `specforge`

Thank you for helping improve `specforge`. This guide documents the repository structure, authoring rules for modules and disciplines, and the verification steps required before opening a pull request.

## Prerequisites

- Node.js `>= 20.0.0`
- `pnpm` (`packageManager` is pinned in `package.json`)

Install dependencies:

```bash
pnpm install
```

## Repository Structure

```text
specforge/
├── cli/
│   ├── dist/index.js          # Committed ESM bundle for `pnpm dlx`
│   ├── src/
│   │   ├── index.ts           # Commander CLI entrypoint
│   │   ├── commands/          # start, kickoff, form, init, update, reconfigure, list, validate
│   │   ├── core/              # schema, parser, catalog, resolver, compiler, generators, web-form
│   │   ├── scripts/           # generate-forms.ts
│   │   └── ui/                # terminal formatting and @clack/prompts wizard
│   └── tests/                 # Vitest unit, matrix, level/cherry-pick, preset, and CLI E2E suites
├── disciplines/
│   └── web/                   # discipline.yaml, capabilities.yaml, presets/, templates/spec/{en,id}/
├── modules/
│   ├── shared/                # backend, database, security, observability, git, ops
│   ├── web/                   # frontend
│   └── bridges/               # cross-domain contracts (access, protocol, realtime, auth, conventions, web)
├── templates/                 # AGENTS.md.tmpl, DISCOVERY_GUIDE.md.tmpl
└── docs/
    ├── index.html             # Committed standalone interactive Web Form
    └── decisions/             # Architecture Decision Records (ADR-001..ADR-NNN)
```

## Authoring Modules (`modules/**/*.md`)

`specforge` follows a strict **1 module = 1 canonical English Markdown file** rule (see [ADR-002](docs/decisions/ADR-002-single-file-leveling-and-declarative-cherry-pick-engine.md) and [ADR-003](docs/decisions/ADR-003-canonical-english-modules-with-bilingual-ux.md)).

### Frontmatter Schema

Every module file must begin with valid YAML frontmatter matching `ModuleFrontmatterSchema`:

```yaml
---
id: backend/framework/go-echo
domain: backend                # frontend | backend | database | security | observability | git | ops | bridge
group: framework               # logical group name (or "core" / "discipline" for internal modules)
title: Go + Echo
description: Concise one-line summary of the module
order: 22                      # integer sort weight inside the compiled guide
disciplines:
  - shared                     # ["shared"] or specific discipline IDs like ["web"]
min_level: L2                  # L1 | L2 | L3 | L4 (default: L1)
max_level: L4                  # L1 | L2 | L3 | L4 (default: L4, must be >= min_level)
discipline_delta: web          # optional, only for modules/shared/<domain>/discipline/<id>.md
provides:
  - lang:go
requires:
  - db:sql
conflicts:
  - backend/framework/go-gin
auto_include: []
---
```

### Fence-Safe Level Depth Blocks

To vary guidance depth across `L1` to `L4` without duplicating files, wrap deeper sections inside HTML comment markers:

```markdown
<!-- level: L2+ -->
Rules included at L2, L3, and L4.
<!-- /level -->

<!-- level: L3+ -->
Rules included at L3 and L4.
<!-- /level -->

<!-- level: L4 -->
Rules included only at L4.
<!-- /level -->
```

Supported expressions are exact levels (`L1`, `L2`, `L3`, `L4`), lower bounds (`L2+`, `L3+`), and ranges (`L1..L2`, `L2..L3`). The parser tracks fenced code blocks (` ``` ` and `~~~`) so example snippets are never stripped, and `pnpm validate` fails on any unclosed, nested, or malformed directive.

### Bridge Routing and Checklists

- Modules with `domain: bridge` must route sections to concrete target domains using `<!-- target: frontend -->`, `<!-- target: backend -->`, `<!-- target: database -->`, `<!-- target: security -->`, `<!-- target: observability -->`, `<!-- target: ops -->`, or `<!-- target: git -->`.
- Domain modules may also use `<!-- target: ... -->` when a rule must sync into a second domain (for example, `database/backup-dr/pitr-wal-archiving` routes alerts to `observability` and off-site storage rules to `ops`).
- Append actionable verification items under `<!-- checklist -->` at the end of a block; the compiler merges and deduplicates them into a single `Validation Checklist` section per guide.

### Strictly Delta Stacked Guides

Universal domains (`git`, `ops`, `security`, `observability`) compile from `modules/shared/<domain>/_core.md` followed by `modules/shared/<domain>/discipline/<id>.md` into one output file.

- Put discipline-neutral rules in `_core.md`.
- Put strictly discipline-specific rules in `discipline/<id>.md`. Never repeat rules already stated in `_core.md`.

## Adding Cherry-Picks and Presets

- **Cherry-pick capabilities:** Add an entry to `disciplines/<id>/capabilities.yaml` with `id`, bilingual `title`/`description`/`why_it_matters` (`en` and `id`), `from_level`, `allowed_base_levels` (strictly lower than `from_level`), `unlock_domains`, `unlock_spec_files`, `unlock_modules`, and `auto_select_modules`.
- **Presets:** Add a YAML file under `disciplines/<id>/presets/<preset-id>.yaml` declaring `id`, `discipline`, `level`, optional `mode`/`exposure`, `cherry_picks`, bilingual `title`/`description`, `domains`, and `modules`. Every preset is automatically verified by `pnpm validate`.

## Adding a New Discipline

To contribute a new discipline (such as `mobile`, `data`, `ds`, `ml`, or `ai`):

1. Create `disciplines/<id>/discipline.yaml` defining binding `L1` to `L4` rules, active/conditional domains, SPEC filenames, and modes in both `en` and `id`.
2. Create `disciplines/<id>/capabilities.yaml` (cherry-picks) and at least one validated preset in `disciplines/<id>/presets/`.
3. Add bilingual SPEC templates with identical filenames in `disciplines/<id>/templates/spec/en/` and `disciplines/<id>/templates/spec/id/`.
4. Add discipline-specific modules under `modules/<id>/` and strictly-delta files under `modules/shared/<domain>/discipline/<id>.md` where needed.
5. Add compatibility matrix and preset E2E tests under `cli/tests/`.

## Verification Before Opening a PR

Run the exact CI suite locally and ensure generated artifacts (`cli/dist/index.js` and `docs/index.html`) have zero drift:

```bash
pnpm typecheck
pnpm test
pnpm validate
pnpm build
pnpm generate-forms
git diff --exit-code cli/dist docs/index.html
```

## Commit Style

Use Conventional Commits with concise, imperative descriptions:

```text
<type>(<scope>): <short description>
```

Common types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`. Keep commits atomic so catalog content, engine logic, tests, and documentation changes are easy to review.
