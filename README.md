# specforge

[English](README.md) | [Bahasa Indonesia](README.id.md)

`specforge` is an open-source multi-discipline playbook engine and CLI composer for AI coding agents. It guides projects from early discovery to compiled engineering standards (`docs/guide/*_GUIDE.md`) and paired project specifications (`docs/spec/*_SPEC.md`) without burying small apps under enterprise rules.

Version `1.0.0` ships the complete **Web Development** catalog (222 modular rules, 4 binding levels `L1` to `L4`, 9 declarative cherry-picks, 20 bilingual SPEC templates, and 6 presets) on an extensible multi-discipline core ready for future tracks.

## Why specforge Exists

Most AI coding setups either skip architectural decisions completely (leaving developers with fragile code they do not understand) or dump massive enterprise rulebooks onto simple projects.

`specforge` solves both sides:

1. **Progressive proportionality (`L1` to `L4`):** A static landing page (`L1`) gets 1 short `PROJECT_BRIEF.md` and 2 lean guides (`FRONTEND_GUIDE.md`, `GIT_GUIDE.md`). A commercial production app (`L3`) gets 8 paired SPEC files and 7 domain guides. Higher-level rules stay hidden until your project actually needs them.
2. **Educational by default:** Both `DISCOVERY_GUIDE.md` and `SPEC_CHECKLIST.md` require the AI agent to explain *why each architectural decision matters* in plain language before you confirm it. Vibe coders and junior-to-mid engineers learn the trade-offs behind what they ship instead of treating the codebase as a black box.
3. **Strict `SPEC` vs `GUIDE` separation:** `docs/spec/` records *what* you are building and *why* (`[Decision]`, `[Proposal]`, `[Open]`). `docs/guide/` holds *how* the AI writes code. Neither duplicates the other.

## Quick Start

Run directly with Node.js `>= 20` and `pnpm` (no global install needed):

```bash
# 1. Start structured discovery in your target project directory
pnpm dlx github:Ardiyanto24/specforge start

# Or use Indonesian for all prompts, discovery guides, and SPEC templates:
pnpm dlx github:Ardiyanto24/specforge start --lang id
```

Ask your AI coding agent to follow `.playbook/DISCOVERY_GUIDE.md`. Once the interview reaches `>= 95%` confidence and you approve the project scope and level, the agent writes `.playbook/profile.yaml`. Then continue:

```bash
# 2. Generate profile-filtered checklist, module form, and level-appropriate SPEC templates
pnpm dlx github:Ardiyanto24/specforge kickoff

# 3. Preview compatibility and output files without writing
pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --dry-run

# 4. Compile docs/guide/*_GUIDE.md, root AGENTS.md, and .playbook/manifest.json
pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md
```

Want to jump straight in with a validated preset?

```bash
pnpm dlx github:Ardiyanto24/specforge init --preset web-l3-go-nextjs-pg-vps --yes
```

## Interactive Web Form

Prefer configuring visually in your browser? Open the standalone offline configurator at [`docs/index.html`](docs/index.html) (or via GitHub Pages once published at `https://ardiyanto24.github.io/specforge/`).

The Web Form runs with zero external dependencies and supports:

- Discipline and `L1` to `L4` level selection with binding scope and hard boundaries
- Interactive cherry-pick toggles with a live `>= 3` upgrade recommendation banner
- Real-time compatibility filtering and conflict explanations
- 6 one-click preset loaders
- Live `EN | ID` language toggle (including `--lang id` CLI flag generation)
- Copy and download for `.playbook/profile.yaml`, `PLAYBOOK_FORM.md`, and exact CLI commands

You can also export a local copy anytime via `specforge form --format web`.

## 4-Stage Workflow

1. **`specforge start`:** Drops `.playbook/DISCOVERY_GUIDE.md` containing the `interview-me` protocol (1 focused question + explicit guess per turn, want-vs-should-want probe, `>= 95%` confidence stop rule, mandatory `Out of Scope` confirmation, and plain-language *"why this matters"* teaching rules).
2. **Profile lock (`.playbook/profile.yaml`):** Records discipline, Base Level (`L1` to `L4`), architecture mode (`static`, `client-only`, `baas`, `fullstack`), exposure profile (`L3+`), and any cherry-picks.
3. **`specforge kickoff`:** Reads `.playbook/profile.yaml` and generates `.playbook/SPEC_CHECKLIST.md`, `.playbook/PLAYBOOK_FORM.md`, and level-appropriate `docs/spec/*.md` templates, hiding every domain and module above your level unless unlocked by a cherry-pick.
4. **`specforge init` / `update` / `reconfigure`:** Compiles `docs/guide/*_GUIDE.md` with compile-time `<!-- level: ... -->` filtering and stacked shared guides, creates one thin `AGENTS.md` router at root, and supports safe non-destructive level upgrades as your product grows.

## Target Workspace Layout

`specforge` keeps your repository root clean with only one routing file (`AGENTS.md`):

```text
my-web-project/
├── AGENTS.md                      # Thin root router (SPEC <-> GUIDE + AI language rule)
├── .playbook/
│   ├── DISCOVERY_GUIDE.md         # Generated by `specforge start`
│   ├── profile.yaml               # Written after discovery interview
│   ├── SPEC_CHECKLIST.md          # Profile-filtered decision checklist (`kickoff`)
│   ├── PLAYBOOK_FORM.md           # Profile-filtered module form (`kickoff`)
│   └── manifest.json              # Active catalog version, profile, and resolved modules
└── docs/
    ├── spec/                      # 1 file at L1/L2, up to 8 files at L3/L4
    ├── guide/                     # Compiled *_GUIDE.md execution rules
    └── adr/                       # Scaffolded automatically at L4
```

## Web Development Leveling (`L1` to `L4`)

| Level | Scope | SPEC Footprint | GUIDE Footprint | Hard Boundaries |
|---|---|---|---|---|
| **L1** | Static & informational web (landing pages, docs, portfolios) | `PROJECT_BRIEF.md` (1) | `FRONTEND`, `GIT` (2) | No user accounts, no owned DB, no custom backend, no payments |
| **L2** | Interactive web app & lite MVP (validation, small internal tools) | `PROJECT_SPEC.md` (1) | `FRONTEND`, `GIT` + conditional `BACKEND`, `DATABASE`, `OPS` (2 to 5) | No real payment webhooks, no granular RBAC/multi-tenant, no async job queues |
| **L3** | Commercial / production web app (paying or public users) | `PROJECT_SPEC`, `FEATURE_SPEC` + 6 domain specs (8) | All 7 guides (`FRONTEND`, `BACKEND`, `DATABASE`, `SECURITY`, `OBSERVABILITY`, `GIT`, `OPS`) | No hard multi-tenant RLS, no immutable compliance ledger, no MFE/microservices |
| **L4** | Enterprise / high-scale / regulated platform | Full L3 8 specs + mandatory `docs/adr/` | All 7 guides with full L4 rules + stacked deltas | Major architectural and boundary changes require an ADR before coding |

## Declarative Cherry-Pick Capabilities (Web)

Need one higher-level capability without adopting the entire next level's ceremony? Enable a named bundle from `disciplines/web/capabilities.yaml`:

| Cherry-Pick ID | From -> Base | What It Unlocks |
|---|---|---|
| `baas-form-persistence` | L2 -> L1 | Lightweight BaaS/SQLite contact form and lead storage on static sites without full backend/auth |
| `payment-webhook-integrity` | L3 -> L2 | `payment-webhooks`, `idempotency-key`, `financial-webhook-hardening`, and versioned DB rules |
| `security-hardening-pack` | L3 -> L2 | Activates `SECURITY_SPEC.md` + `SECURITY_GUIDE.md` early at L2 |
| `observability-pack` | L3 -> L2 | Activates `OBSERVABILITY_SPEC.md` + `OBSERVABILITY_GUIDE.md` early at L2 |
| `background-jobs-queue` | L3 -> L2 | `db-backed-queue`, `redis-queue`, `scheduled-cron-jobs`, `transactional-notif`, Redis cache |
| `multi-tenant-isolation` | L4 -> L3 | `multi-tenant`, PostgreSQL `rls` or `multi-role`/`multi-schema`, and `abac-tenant-isolated` |
| `audit-compliance-pack` | L4 -> L3 | `audit-log-ledger`, `column-encryption`, `immutable-tamper-evident`, `encrypted-vault-compliance` |
| `high-availability-db` | L4 -> L3 | `primary-replica`, `connection-pooler`, and `zero-downtime-expand-contract` migrations |
| `multi-app-monorepo` | L4 -> L3 | `multi-app-monorepo`, `shared-design-system`, and `git/versioning/scoped` |

**Guardrail:** Selecting **3 or more cherry-picks** from `L(n+1)` triggers a non-blocking soft warning recommending an upgrade to Base Level `L(n+1)` so your stack does not become patchwork.

## Built-in Web Presets

| Preset ID | Level | Stack Summary |
|---|---|---|
| `web-l1-astro-static` | L1 | Astro + SSG + Tailwind + SEO public discovery + static hosting (1 BRIEF, 2 GUIDEs) |
| `web-l2-nextjs-supabase-mvp` | L2 | Next.js + Tailwind + headless UI + RSC/RHF+Zod + BaaS Direct + Supabase + Vercel |
| `web-l2-hono-turso-serverless` | L2 | React+Vite (CSR) + Node Hono (`serverless-functions`) + Drizzle + Turso/LibSQL + Cloudflare |
| `web-l3-go-nextjs-pg-vps` | L3 | Go Echo (`modular-monolith`, `three-layer`) + Next.js (hybrid, BFF) + OpenAPI + Postgres VPS (`sqlc`, `goose`, PITR, `db-backed-queue`) + Caddy |
| `web-l3-fastapi-nextjs-pg` | L3 | Python FastAPI (`modular-monolith`, `vertical-slice`) + Next.js + reverse proxy + JWT cookie + Managed Postgres (`sqlalchemy-async`, `alembic`, `pgvector`) + Redis |
| `web-l4-enterprise-multi-tenant` | L4 | Rust Axum (`clean-architecture`) + Next.js monorepo + shared design system + API Gateway + Postgres (`multi-tenant`, RLS, primary-replica, pooler, audit ledger, column encryption) + SSO + OpenTelemetry + `docs/adr/` |

## Bilingual Support (`--lang en|id`)

- **Default language:** English (`en`).
- **Indonesian (`--lang id` or `lang: id` in `.playbook/profile.yaml`):** Translates all CLI prompts, warnings, `DISCOVERY_GUIDE.md`, `SPEC_CHECKLIST.md`, `PLAYBOOK_FORM.md`, SPEC templates, Web Form UI, and writes an explicit rule in `AGENTS.md` telling your AI agent to converse and author `docs/spec/` in Indonesian.
- **Canonical English technical modules:** Source modules in `modules/**/*.md` stay single-source in English (`1 module = 1 file`) so rules never drift between languages and AI coding agents execute constraints with maximum precision. See [ADR-003](docs/decisions/ADR-003-canonical-english-modules-with-bilingual-ux.md).

## CLI Commands

| Command | Purpose |
|---|---|
| `specforge start` | Write `.playbook/DISCOVERY_GUIDE.md` (non-destructive unless `--force`) |
| `specforge kickoff` | Read `.playbook/profile.yaml` (or `--preset` / `--discipline` / `--level`) and write filtered `.playbook/SPEC_CHECKLIST.md`, `.playbook/PLAYBOOK_FORM.md`, and `docs/spec/*.md` |
| `specforge form` | Export a standalone module selection form (`--format md\|yaml\|web`) |
| `specforge init` | Compile `docs/guide/*_GUIDE.md`, root `AGENTS.md`, and `.playbook/manifest.json` from `--config`, `--preset`, `--profile`, flags, or interactive wizard |
| `specforge update` | Recompile `docs/guide/*_GUIDE.md` from the latest catalog without touching `AGENTS.md` or `docs/spec/` |
| `specforge reconfigure` | Add/remove modules, toggle `--cherry-pick`, switch `--lang`, or upgrade `--level` non-destructively (scaffolds missing specs/ADR dir without overwriting existing specs; preserves `AGENTS.md` unless `--force-agents`) |
| `specforge list` | Inspect disciplines, levels, cherry-picks, presets (`--presets`), or level-filtered modules (`--json`) |
| `specforge validate` | Run full integrity checks across modules, level blocks, cherry-picks, SPEC template parity, and presets |

## Architecture Decisions

Key design trade-offs are documented in `docs/decisions/`:

- [ADR-001: Unified Multi-Discipline Repository Architecture and Stacked Shared Guides](docs/decisions/ADR-001-unified-multi-discipline-and-stacked-shared-guides.md)
- [ADR-002: Single-File Leveling (L1-L4) and Declarative Cherry-Pick Engine](docs/decisions/ADR-002-single-file-leveling-and-declarative-cherry-pick-engine.md)
- [ADR-003: Canonical English Technical Modules with Full EN/ID User Experience](docs/decisions/ADR-003-canonical-english-modules-with-bilingual-ux.md)
- [ADR-004: `.playbook/` Target Workspace Layout, Web 8 SPEC + 7 GUIDE Model, and Non-Destructive Level Upgrades](docs/decisions/ADR-004-playbook-workspace-layout-and-web-spec-guide-architecture.md)

## Contributing & License

Contributions for new modules, compatibility refinements, and new engineering disciplines are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for the module schema, level-block syntax, and local verification checks. See [CHANGELOG.md](CHANGELOG.md) for release history.

Licensed under the [MIT License](LICENSE).
