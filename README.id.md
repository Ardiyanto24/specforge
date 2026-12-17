# specforge

[English](README.md) | [Bahasa Indonesia](README.id.md)

`specforge` adalah mesin playbook multi-disiplin dan CLI composer open-source untuk AI coding agent. Tool ini memandu proyek sejak tahap discovery awal hingga kompilasi standar teknis (`docs/guide/*_GUIDE.md`) dan dokumen spesifikasi proyek (`docs/spec/*_SPEC.md`) secara proporsional tanpa membebani aplikasi kecil dengan aturan enterprise.

Versi `1.0.0` hadir dengan katalog **Pengembangan Web** lengkap (222 modul aturan, 4 level mengikat `L1` hingga `L4`, 9 cherry-pick deklaratif, 20 template SPEC dwibahasa, dan 6 preset) di atas inti multi-disiplin yang siap diperluas ke disiplin lain.

## Mengapa specforge Dibuat

Banyak alur kerja AI coding langsung menulis kode tanpa keputusan arsitektur (sehingga developer tidak memahami apa yang sedang dibangun), atau sebaliknya menumpuk aturan produksi besar ke situs kecil yang seharusnya sederhana.

`specforge` menyelesaikan keduanya:

1. **Proporsional bertingkat (`L1` hingga `L4`):** Situs statis (`L1`) cukup memakai 1 `PROJECT_BRIEF.md` ringkas dan 2 panduan (`FRONTEND_GUIDE.md`, `GIT_GUIDE.md`). Aplikasi komersial (`L3`) memakai 8 file SPEC berpasangan dan 7 panduan domain. Aturan level tinggi tetap tersembunyi sampai proyek benar-benar membutuhkannya.
2. **Edukatif sejak awal:** `DISCOVERY_GUIDE.md` dan `SPEC_CHECKLIST.md` mewajibkan AI selalu menjelaskan *mengapa setiap keputusan arsitektur itu penting* dengan bahasa sederhana sebelum Anda menyetujuinya. Vibe coder dan engineer pemula hingga menengah bisa belajar trade-off di balik sistem yang dibangun.
3. **Pemisahan tegas `SPEC` vs `GUIDE`:** `docs/spec/` mencatat *apa* yang dibangun dan *kenapa* (`[Putusan]`, `[Usulan]`, `[Terbuka]`). `docs/guide/` berisi aturan teknis *bagaimana* AI menulis kode. Tidak ada duplikasi antar keduanya.

## Mulai Cepat

Jalankan langsung dengan Node.js `>= 20` dan `pnpm` tanpa instalasi global:

```bash
# 1. Mulai discovery terstruktur di folder proyek target (Bahasa Indonesia)
pnpm dlx github:Ardiyanto24/specforge start --lang id
```

Minta AI coding agent Anda mengikuti `.playbook/DISCOVERY_GUIDE.md`. Setelah wawancara mencapai keyakinan `>= 95%` dan Anda menyetujui ruang lingkup serta level proyek, AI menulis `.playbook/profile.yaml`. Lalu lanjutkan:

```bash
# 2. Turunkan checklist, formulir modul tersaring, dan template SPEC sesuai level
pnpm dlx github:Ardiyanto24/specforge kickoff --lang id

# 3. Pratinjau kompatibilitas dan daftar file tanpa menulis ke disk
pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang id --dry-run

# 4. Kompilasi docs/guide/*_GUIDE.md, AGENTS.md di root, dan .playbook/manifest.json
pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang id
```

Ingin langsung memakai preset tervalidasi?

```bash
pnpm dlx github:Ardiyanto24/specforge init --preset web-l3-go-nextjs-pg-vps --lang id --yes
```

## Formulir Web Interaktif

Ingin menyusun konfigurasi secara visual di browser? Buka konfigurator mandiri offline di [`docs/index.html`](docs/index.html) (atau melalui GitHub Pages setelah dipublikasikan di `https://ardiyanto24.github.io/specforge/`).

Formulir Web ini berjalan tanpa dependensi eksternal dan mendukung:

- Pemilihan disiplin dan Base Level `L1` hingga `L4` lengkap dengan ringkasan cakupan dan batas tegas
- Toggle cherry-pick interaktif dengan banner peringatan lunak otomatis saat memilih `>= 3` cherry-pick
- Penyaringan kompatibilitas dan penjelasan konflik secara real-time
- 6 tombol pemuat cepat preset
- Switcher bahasa `EN | ID` langsung (termasuk penambahan flag `--lang id` pada perintah CLI)
- Salin dan unduh `.playbook/profile.yaml`, `PLAYBOOK_FORM.md`, dan perintah CLI siap pakai

Anda juga bisa mengekspor salinan lokal kapan saja lewat `specforge form --format web --lang id`.

## Alur Kerja 4 Tahap

1. **`specforge start`:** Menurunkan `.playbook/DISCOVERY_GUIDE.md` berisi protokol `interview-me` (1 pertanyaan terarah + tebakan eksplisit per giliran, uji *ingin vs seharusnya dibutuhkan*, batas berhenti objektif `>= 95%`, konfirmasi wajib `Di Luar Ruang Lingkup`, dan aturan edukasi *"mengapa ini penting"*).
2. **Kunci profil (`.playbook/profile.yaml`):** Mencatat disiplin, Base Level (`L1` hingga `L4`), mode arsitektur (`static`, `client-only`, `baas`, `fullstack`), profil paparan (`L3+`), dan daftar cherry-pick.
3. **`specforge kickoff`:** Membaca `.playbook/profile.yaml` lalu menghasilkan `.playbook/SPEC_CHECKLIST.md`, `.playbook/PLAYBOOK_FORM.md`, dan template `docs/spec/*.md` sesuai level, sambil menyembunyikan domain dan modul di atas level proyek kecuali dibuka lewat cherry-pick.
4. **`specforge init` / `update` / `reconfigure`:** Mengompilasi `docs/guide/*_GUIDE.md` dengan penyaringan blok `<!-- level: ... -->` dan panduan bersama bertumpuk (*stacked*), membuat 1 file tipis `AGENTS.md` di root, serta mendukung naik level non-destruktif saat proyek berkembang.

## Struktur Output di Proyek Target

`specforge` menjaga root repositori proyek tetap bersih dengan satu file routing (`AGENTS.md`):

```text
proyek-web-saya/
├── AGENTS.md                      # 1 file tipis di root (routing SPEC <-> GUIDE + aturan bahasa AI)
├── .playbook/
│   ├── DISCOVERY_GUIDE.md         # Diturunkan oleh `specforge start`
│   ├── profile.yaml               # Ditulis setelah wawancara discovery
│   ├── SPEC_CHECKLIST.md          # Checklist keputusan tersaring (`kickoff`)
│   ├── PLAYBOOK_FORM.md           # Formulir modul tersaring (`kickoff`)
│   └── manifest.json              # Manifest versi katalog, profil, dan modul aktif
└── docs/
    ├── spec/                      # 1 file di L1/L2, hingga 8 file di L3/L4
    ├── guide/                     # File *_GUIDE.md hasil kompilasi
    └── adr/                       # Dibuat otomatis di L4
```

## Leveling Pengembangan Web (`L1` hingga `L4`)

| Level | Cakupan | Dokumen SPEC | Dokumen GUIDE | Batas Tegas (Tidak Termasuk) |
|---|---|---|---|---|
| **L1** | Web statis & informasional (landing page, dokumentasi, portofolio) | `PROJECT_BRIEF.md` (1) | `FRONTEND`, `GIT` (2) | Tanpa akun login, tanpa DB sendiri, tanpa backend kustom, tanpa pembayaran |
| **L2** | Aplikasi web interaktif & MVP ringan (validasi ide, alat internal kecil) | `PROJECT_SPEC.md` (1) | `FRONTEND`, `GIT` + kondisional `BACKEND`, `DATABASE`, `OPS` (2 sampai 5) | Tanpa webhook pembayaran nyata, tanpa RBAC granular/multi-tenant, tanpa job queue asinkron |
| **L3** | Aplikasi web komersial / produksi (pengguna publik atau berbayar) | `PROJECT_SPEC`, `FEATURE_SPEC` + 6 SPEC domain (8) | Seluruh 7 panduan (`FRONTEND`, `BACKEND`, `DATABASE`, `SECURITY`, `OBSERVABILITY`, `GIT`, `OPS`) | Tanpa isolasi multi-tenant RLS keras, tanpa audit ledger immutable, tanpa MFE/microservices |
| **L4** | Platform enterprise / skala tinggi / teregulasi | 8 SPEC penuh + `docs/adr/` wajib | Seluruh 7 panduan dengan aturan L4 penuh + delta bertumpuk | Perubahan arsitektur dan batas data besar wajib dicatat dalam ADR sebelum coding |

## Daftar 9 Kemampuan Cherry-Pick Web

Butuh satu kemampuan dari level berikutnya tanpa menarik seluruh seremoni level tersebut? Aktifkan bundel resmi dari `disciplines/web/capabilities.yaml`:

| ID Cherry-Pick | Asal -> Base | Yang Otomatis Dibuka |
|---|---|---|
| `baas-form-persistence` | L2 -> L1 | Penyimpanan form kontak/leads ringan ke BaaS/SQLite pada situs statis tanpa backend/auth penuh |
| `payment-webhook-integrity` | L3 -> L2 | `payment-webhooks`, `idempotency-key`, `financial-webhook-hardening`, dan disiplin migrasi DB berversi |
| `security-hardening-pack` | L3 -> L2 | Mengaktifkan pasangan `SECURITY_SPEC.md` + `SECURITY_GUIDE.md` lebih awal di L2 |
| `observability-pack` | L3 -> L2 | Mengaktifkan pasangan `OBSERVABILITY_SPEC.md` + `OBSERVABILITY_GUIDE.md` lebih awal di L2 |
| `background-jobs-queue` | L3 -> L2 | `db-backed-queue`, `redis-queue`, `scheduled-cron-jobs`, `transactional-notif`, dan cache Redis |
| `multi-tenant-isolation` | L4 -> L3 | `multi-tenant`, PostgreSQL `rls` atau `multi-role`/`multi-schema`, dan `abac-tenant-isolated` |
| `audit-compliance-pack` | L4 -> L3 | `audit-log-ledger`, `column-encryption`, `immutable-tamper-evident`, `encrypted-vault-compliance` |
| `high-availability-db` | L4 -> L3 | `primary-replica`, `connection-pooler`, dan migrasi `zero-downtime-expand-contract` |
| `multi-app-monorepo` | L4 -> L3 | `multi-app-monorepo`, `shared-design-system`, dan `git/versioning/scoped` |

**Guardrail:** Memilih **3 atau lebih cherry-pick** dari `L(n+1)` memicu peringatan lunak (tidak memblokir) agar Anda mempertimbangkan naik ke Base Level `L(n+1)` supaya arsitektur tidak menjadi tambal-sulam.

## 6 Preset Web Siap Pakai

| Preset ID | Level | Ringkasan Stack |
|---|---|---|
| `web-l1-astro-static` | L1 | Astro + SSG + Tailwind + SEO publik + static hosting (1 BRIEF, 2 GUIDE) |
| `web-l2-nextjs-supabase-mvp` | L2 | Next.js + Tailwind + komponen headless + RSC/RHF+Zod + BaaS Direct + Supabase + Vercel |
| `web-l2-hono-turso-serverless` | L2 | React+Vite (CSR) + Node Hono (`serverless-functions`) + Drizzle + Turso/LibSQL + Cloudflare |
| `web-l3-go-nextjs-pg-vps` | L3 | Go Echo (`modular-monolith`, `three-layer`) + Next.js (hybrid, BFF) + OpenAPI + Postgres VPS (`sqlc`, `goose`, PITR, `db-backed-queue`) + Caddy |
| `web-l3-fastapi-nextjs-pg` | L3 | Python FastAPI (`modular-monolith`, `vertical-slice`) + Next.js + reverse proxy + JWT cookie + Postgres Managed (`sqlalchemy-async`, `alembic`, `pgvector`) + Redis |
| `web-l4-enterprise-multi-tenant` | L4 | Rust Axum (`clean-architecture`) + Next.js monorepo + shared design system + API Gateway + Postgres (`multi-tenant`, RLS, primary-replica, pooler, audit ledger, enkripsi kolom) + SSO + OpenTelemetry + `docs/adr/` |

## Strategi Dwibahasa (`--lang en|id`)

- **Bahasa default:** Inggris (`en`).
- **Bahasa Indonesia (`--lang id` atau `lang: id` di `.playbook/profile.yaml`):** Menerjemahkan seluruh prompt CLI, peringatan, `DISCOVERY_GUIDE.md`, `SPEC_CHECKLIST.md`, `PLAYBOOK_FORM.md`, template SPEC, antarmuka Web Form, dan menulis aturan eksplisit di `AGENTS.md` agar AI berdiskusi serta menyusun `docs/spec/` dalam Bahasa Indonesia.
- **Modul teknis kanonikal berbahasa Inggris:** Sumber modul di `modules/**/*.md` dikelola dalam satu berkas berbahasa Inggris (`1 modul = 1 file`) agar aturan teknis tidak pernah melenceng antar bahasa dan dipatuhi maksimal oleh AI coding agent. Lihat [ADR-003](docs/decisions/ADR-003-canonical-english-modules-with-bilingual-ux.md).

## Perintah CLI

| Perintah | Kegunaan |
|---|---|
| `specforge start` | Menulis `.playbook/DISCOVERY_GUIDE.md` (aman, tidak menimpa kecuali `--force`) |
| `specforge kickoff` | Membaca `.playbook/profile.yaml` (atau `--preset` / `--discipline` / `--level`) lalu menurunkan `.playbook/SPEC_CHECKLIST.md`, `.playbook/PLAYBOOK_FORM.md`, dan `docs/spec/*.md` tersaring |
| `specforge form` | Mengekspor formulir pemilihan modul mandiri (`--format md\|yaml\|web`) |
| `specforge init` | Mengompilasi `docs/guide/*_GUIDE.md`, `AGENTS.md`, dan `.playbook/manifest.json` dari `--config`, `--preset`, `--profile`, flag, atau wizard interaktif |
| `specforge update` | Mengompilasi ulang `docs/guide/*_GUIDE.md` dari katalog terbaru tanpa menyentuh `AGENTS.md` atau `docs/spec/` |
| `specforge reconfigure` | Menambah/menghapus modul, mengubah `--cherry-pick`, mengganti `--lang`, atau menaikkan `--level` secara non-destruktif (membuat SPEC/folder ADR baru tanpa menimpa SPEC lama; menjaga `AGENTS.md` kecuali `--force-agents`) |
| `specforge list` | Melihat daftar disiplin, level, cherry-pick, preset (`--presets`), atau modul tersaring (`--json`) |
| `specforge validate` | Menjalankan validasi integritas seluruh modul, blok level, cherry-pick, paritas template SPEC, dan preset |

## Keputusan Arsitektur (ADR)

Alasan di balik keputusan desain utama tercatat di `docs/decisions/`:

- [ADR-001: Unified Multi-Discipline Repository Architecture and Stacked Shared Guides](docs/decisions/ADR-001-unified-multi-discipline-and-stacked-shared-guides.md)
- [ADR-002: Single-File Leveling (L1-L4) and Declarative Cherry-Pick Engine](docs/decisions/ADR-002-single-file-leveling-and-declarative-cherry-pick-engine.md)
- [ADR-003: Canonical English Technical Modules with Full EN/ID User Experience](docs/decisions/ADR-003-canonical-english-modules-with-bilingual-ux.md)
- [ADR-004: `.playbook/` Target Workspace Layout, Web 8 SPEC + 7 GUIDE Model, and Non-Destructive Level Upgrades](docs/decisions/ADR-004-playbook-workspace-layout-and-web-spec-guide-architecture.md)

## Kontribusi & Lisensi

Kontribusi untuk modul baru, perbaikan kompatibilitas, dan disiplin rekayasa baru sangat diterima. Baca [CONTRIBUTING.md](CONTRIBUTING.md) untuk skema frontmatter modul, sintaks blok level, dan perintah verifikasi lokal. Lihat [CHANGELOG.md](CHANGELOG.md) untuk riwayat rilis.

Dilisensikan di bawah [Lisensi MIT](LICENSE).
