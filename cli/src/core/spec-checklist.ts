import type { Catalog, DisciplinesSelectionMap } from "./catalog.js";
import { normalizeOutDir } from "./generators.js";
import {
  DOMAIN_META,
  formatRequirementLabel,
  getDomainLabel,
  getGroupMeta,
  sortGroupNames,
} from "./groups.js";
import { DEFAULT_LANG, getMessages, pickText, type Lang } from "./i18n.js";
import type { ParsedModule } from "./parser.js";
import {
  DOMAINS,
  FEATURE_SPEC_FILENAME,
  PROJECT_BRIEF_FILENAME,
  PROJECT_SPEC_FILENAME,
  compareLevels,
  getGuideFilename,
  getSpecFilename,
  isSpecDomain,
  maxLevel,
  type Domain,
  type Level,
  type ModuleDomain,
  type ProfileConfig,
} from "./schema.js";
import { normalizeSpecDir, resolveSpecTemplateFiles } from "./spec-templates.js";

export interface SpecChecklistOptions {
  profile?: ProfileConfig;
  disciplines?: DisciplinesSelectionMap;
  domains?: readonly Domain[];
  lang?: Lang;
  specDir?: string;
  outDir?: string;
}

export interface ProfileWarning {
  discipline: string;
  baseLevel: Level;
  fromLevel: Level;
  count: number;
  message: string;
}

const DOMAIN_SPEC_QUESTIONS: Readonly<Record<ModuleDomain, Readonly<Record<Lang, readonly string[]>>>> = {
  frontend: {
    en: [
      "Pages, routes, and core user journeys (public pages vs authenticated views, empty/loading/error states).",
      "Target devices, accessibility baseline, and SEO or social-sharing requirements for public pages.",
      "Design direction, styling approach, and whether any rich text, offline caching, or heavy data tables are needed.",
    ],
    id: [
      "Daftar halaman, rute, dan alur utama pengguna (halaman publik vs area login, serta state kosong/loading/galat).",
      "Perangkat target, standar aksesibilitas dasar, dan kebutuhan SEO atau pratinjau tautan publik.",
      "Arah tampilan, pendekatan styling, serta kebutuhan khusus seperti rich text, cache offline, atau tabel padat data.",
    ],
  },
  backend: {
    en: [
      "Core business entities, domain workflows, and state transitions (such as order, booking, or approval lifecycle).",
      "External integrations (payment gateways, email/SMS providers, webhooks) and failure/retry expectations.",
      "Background jobs, scheduled tasks, and throughput or response-time expectations for key endpoints.",
    ],
    id: [
      "Entitas bisnis utama, alur kerja domain, dan transisi status (misalnya siklus order, booking, atau persetujuan).",
      "Integrasi pihak ketiga (payment gateway, provider email/SMS, webhook) beserta ekspektasi retry saat gagal.",
      "Pekerjaan latar belakang (background jobs), tugas terjadwal, dan target waktu respons endpoint utama.",
    ],
  },
  bridge: {
    en: [
      "Network path between frontend and backend or BaaS (direct API, BFF, same-origin reverse proxy, or API gateway).",
      "API contract style, authentication/session transport, file upload pattern, and realtime update needs.",
    ],
    id: [
      "Jalur komunikasi antara frontend dan backend atau BaaS (direct API, BFF, reverse proxy same-origin, atau API gateway).",
      "Gaya kontrak API, metode transport autentikasi/sesi, pola unggah file, dan kebutuhan pembaruan realtime.",
    ],
  },
  database: {
    en: [
      "Primary tables or collections, key relationships, uniqueness constraints, and money/timestamp precision rules.",
      "Deletion policy (soft delete vs hard delete), data retention window, and whether multi-tenant isolation is required.",
      "Read/write traffic expectations, caching targets, and recovery goals (RPO/RTO backup expectations).",
    ],
    id: [
      "Tabel atau koleksi utama, relasi kunci, aturan keunikan data, serta ketelitian angka uang dan zona waktu.",
      "Kebijakan hapus data (soft delete vs hard delete), masa simpan data, dan kebutuhan isolasi multi-tenant.",
      "Perkiraan beban baca/tulis, kebutuhan cache, serta target pemulihan data (ekspektasi backup RPO/RTO).",
    ],
  },
  security: {
    en: [
      "Who can reach the application (internal team, general public, or regulated industry) and the top abuse risks.",
      "Roles, permission matrix, and sensitive data inventory (PII, payment metadata, secrets) with masking rules.",
      "Audit trail requirements and compliance constraints (such as UU PDP, GDPR, or financial auditability).",
    ],
    id: [
      "Siapa yang dapat mengakses aplikasi (tim internal, publik luas, atau industri teregulasi) dan risiko penyalahgunaan utamanya.",
      "Daftar peran, matriks hak akses, dan inventaris data sensitif (PII, data transaksi, secret) beserta aturan penyamaraan.",
      "Kebutuhan jejak audit (audit trail) dan tuntutan kepatuhan (misalnya UU PDP, GDPR, atau audit finansial).",
    ],
  },
  observability: {
    en: [
      "Critical user journeys and target SLOs or uptime expectations that deserve alerting.",
      "Key business and security signals to track (failed payments, login spikes, slow queries, error rates).",
      "Alert channels, severity tiers, on-call ownership, and log retention period.",
    ],
    id: [
      "Alur pengguna paling kritis dan target SLO atau uptime yang wajib memicu peringatan.",
      "Sinyal bisnis dan keamanan utama yang dipantau (pembayaran gagal, lonjakan login gagal, query lambat, tingkat galat).",
      "Kanal notifikasi alert, tingkat keparahan, penanggung jawab insiden, dan masa simpan log.",
    ],
  },
  git: {
    en: [
      "Team size, branching preference, pull-request review policy, and release cadence (no GIT_SPEC.md needed).",
    ],
    id: [
      "Ukuran tim, gaya branching, aturan review pull request, dan ritme rilis (tanpa file GIT_SPEC.md).",
    ],
  },
  ops: {
    en: [
      "Environments needed (dev, staging, production), hosting region, and monthly budget or team ops capacity.",
      "Deployment workflow, rollback expectations, secrets storage, and object storage/CDN needs for user assets.",
    ],
    id: [
      "Daftar environment (dev, staging, produksi), wilayah server, serta anggaran bulanan dan kapasitas operasional tim.",
      "Alur deployment, rencana rollback saat rilis bermasalah, penyimpanan secret, serta kebutuhan object storage/CDN.",
    ],
  },
};

export function deriveProfileDomains(
  catalog: Catalog,
  disciplines: DisciplinesSelectionMap,
  explicitDomains?: readonly Domain[],
): Domain[] {
  const domainSet = new Set<Domain>();

  if (explicitDomains && explicitDomains.length > 0) {
    for (const domain of explicitDomains) {
      domainSet.add(domain);
    }
  } else {
    for (const [discId, entry] of Object.entries(disciplines)) {
      const loadedDisc = catalog.getDiscipline(discId);
      if (!loadedDisc) {
        continue;
      }
      const levelDef = loadedDisc.config.levels[entry.level];
      const matchedMode = entry.mode
        ? loadedDisc.config.modes.find((mode) => mode.id === entry.mode)
        : undefined;

      if (matchedMode?.domains && matchedMode.domains.length > 0) {
        for (const domain of matchedMode.domains) {
          domainSet.add(domain);
        }
      } else {
        for (const domain of levelDef.active_domains) {
          domainSet.add(domain);
        }
        for (const domain of levelDef.conditional_domains) {
          domainSet.add(domain);
        }
      }
    }
  }

  for (const [discId, entry] of Object.entries(disciplines)) {
    for (const cpId of entry.cherry_picks ?? []) {
      const bundle = catalog.getCapabilityBundle(discId, cpId);
      if (!bundle || !bundle.allowed_base_levels.includes(entry.level)) {
        continue;
      }
      for (const domain of bundle.unlock_domains) {
        domainSet.add(domain);
      }
    }
  }

  if (domainSet.size === 0) {
    return [...DOMAINS];
  }
  return DOMAINS.filter((domain) => domainSet.has(domain));
}

export function collectCherryPickWarnings(
  catalog: Catalog,
  disciplines: DisciplinesSelectionMap,
  lang: Lang,
): ProfileWarning[] {
  const messages = getMessages(lang);
  const warnings: ProfileWarning[] = [];

  for (const [discId, entry] of Object.entries(disciplines)) {
    const loadedDisc = catalog.getDiscipline(discId);
    const threshold = loadedDisc?.capabilities?.guardrail.warning_threshold ?? 3;
    const byFromLevel = new Map<Level, number>();

    for (const cpId of entry.cherry_picks ?? []) {
      const bundle = catalog.getCapabilityBundle(discId, cpId);
      if (!bundle || !bundle.allowed_base_levels.includes(entry.level)) {
        continue;
      }
      byFromLevel.set(bundle.from_level, (byFromLevel.get(bundle.from_level) ?? 0) + 1);
    }

    for (const [fromLevel, count] of byFromLevel.entries()) {
      if (count >= threshold) {
        warnings.push({
          discipline: discId,
          baseLevel: entry.level,
          fromLevel,
          count,
          message: messages.warnings.cherryPickThreshold(count, fromLevel, entry.level),
        });
      }
    }
  }

  return warnings;
}

export function getHighestProfileLevel(disciplines: DisciplinesSelectionMap): Level {
  let highest: Level = "L1";
  for (const entry of Object.values(disciplines)) {
    highest = maxLevel(highest, entry.level);
  }
  return highest;
}

function getDefaultDisciplines(catalog: Catalog): DisciplinesSelectionMap {
  if (catalog.disciplines.length === 0) {
    return { web: { level: "L3", mode: "fullstack", cherry_picks: [] } };
  }
  const map: Record<string, { level: Level; mode?: string; cherry_picks: string[] }> = {};
  for (const disc of catalog.disciplines) {
    map[disc.config.id] = {
      level: "L3",
      mode: disc.config.levels.L3.default_mode,
      cherry_picks: [],
    };
  }
  return map;
}

function formatModuleOption(mod: ParsedModule, baseLevel: Level, lang: Lang): string {
  const tags: string[] = [];
  if (compareLevels(mod.frontmatter.min_level, baseLevel) > 0) {
    tags.push(
      lang === "id"
        ? `Dibuka cherry-pick (${mod.frontmatter.min_level})`
        : `Unlocked via cherry-pick (${mod.frontmatter.min_level})`,
    );
  }
  if (mod.frontmatter.requires.length > 0) {
    const label = lang === "id" ? "Syarat" : "Requires";
    tags.push(
      `${label}: ${mod.frontmatter.requires.map((ref) => formatRequirementLabel(ref, lang)).join(", ")}`,
    );
  }
  if (mod.frontmatter.auto_include.length > 0) {
    const label = lang === "id" ? "Otomatis tambah" : "Auto-includes";
    tags.push(`${label}: ${mod.frontmatter.auto_include.map((id) => `\`${id}\``).join(", ")}`);
  }
  const suffix = tags.length > 0 ? ` *(${tags.join(" | ")})*` : "";
  return `  - \`${mod.frontmatter.id}\` (**${mod.frontmatter.title}**): ${mod.frontmatter.description}${suffix}`;
}

function renderFilteredGroupsForDomain(
  catalog: Catalog,
  disciplines: DisciplinesSelectionMap,
  domain: ModuleDomain,
  baseLevel: Level,
  lang: Lang,
): string[] {
  const visible = catalog.getVisibleModules({
    disciplines,
    domain,
    includeInternal: false,
  });
  if (visible.length === 0) {
    return [];
  }

  const groupNames = sortGroupNames(
    domain,
    Array.from(new Set(visible.map((m) => m.frontmatter.group))),
  );
  const lines: string[] = [];

  for (const group of groupNames) {
    const meta = getGroupMeta(domain, group, lang);
    const mods = visible.filter((m) => m.frontmatter.group === group);
    if (mods.length === 0) {
      continue;
    }

    const modeLabel = meta.multiple
      ? lang === "id"
        ? "Pilih 0 atau lebih"
        : "Select 0 or more"
      : lang === "id"
        ? "Pilih 1"
        : "Select 1";
    lines.push(`- [ ] **${meta.title}** *(${modeLabel})*: ${meta.description}`);
    for (const mod of mods) {
      lines.push(formatModuleOption(mod, baseLevel, lang));
    }
  }

  return lines;
}

function formatProfileLine(disciplines: DisciplinesSelectionMap): string {
  return Object.entries(disciplines)
    .sort(([a], [b]) => a.localeCompare(b, "en"))
    .map(([id, entry]) => {
      const parts = [`${id}:${entry.level}`];
      if (entry.mode) parts.push(`mode=${entry.mode}`);
      if (entry.exposure) parts.push(`exposure=${entry.exposure}`);
      if (entry.cherry_picks && entry.cherry_picks.length > 0) {
        parts.push(`cherry_picks=[${entry.cherry_picks.join(", ")}]`);
      }
      return parts.join(" ");
    })
    .join("; ");
}

function getTargetSpecLabel(
  domain: Domain,
  highestLevel: Level,
  unlockedSpecs: ReadonlySet<string>,
  specDir: string,
  lang: Lang,
): string {
  if (!isSpecDomain(domain)) {
    return lang === "id" ? "tanpa file SPEC (murni aturan GUIDE)" : "no SPEC file (pure GUIDE)";
  }
  const domainSpec = getSpecFilename(domain);
  if (highestLevel === "L1") {
    return `\`${specDir}/${PROJECT_BRIEF_FILENAME}\``;
  }
  if (highestLevel === "L2") {
    if (unlockedSpecs.has(domainSpec)) {
      return `\`${specDir}/${domainSpec}\``;
    }
    return `\`${specDir}/${PROJECT_SPEC_FILENAME}\``;
  }
  return `\`${specDir}/${domainSpec}\``;
}

export function generateSpecChecklist(
  catalog: Catalog,
  options: SpecChecklistOptions = {},
): string {
  const profile = options.profile;
  const lang = options.lang ?? profile?.lang ?? DEFAULT_LANG;
  const disciplines = options.disciplines ?? profile?.disciplines ?? getDefaultDisciplines(catalog);
  const specDir = normalizeSpecDir(options.specDir ?? profile?.spec_dir);
  const outDir = normalizeOutDir(options.outDir ?? profile?.out_dir ?? "docs/guide");
  const activeDomains = deriveProfileDomains(catalog, disciplines, options.domains);
  const highestLevel = getHighestProfileLevel(disciplines);
  const primaryDiscipline = Object.keys(disciplines).sort((a, b) => a.localeCompare(b, "en"))[0] ?? "web";
  const allCherryPicks = Object.values(disciplines).flatMap((entry) => entry.cherry_picks ?? []);
  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);

  const specFiles = resolveSpecTemplateFiles({
    level: highestLevel,
    domains: activeDomains,
    cherryPicks: allCherryPicks,
    catalog,
    discipline: primaryDiscipline,
  });
  const unlockedSpecs = new Set(specFiles.map((entry) => entry.targetName));
  const visibleCount = catalog.getVisibleModules({ disciplines, includeInternal: false }).length;
  const profileInline = formatProfileLine(disciplines);

  const isId = lang === "id";
  const decisionTag = isId ? "`[Putusan]`" : "`[Decision]`";
  const proposalTag = isId ? "`[Usulan]`" : "`[Proposal]`";
  const openTag = isId ? "`[Terbuka]`" : "`[Open]`";

  const lines: string[] = [
    `<!-- specforge-spec-checklist | catalog v${catalog.version} | lang: ${lang} -->`,
    `<!-- Profile: ${profileInline} | Active domains: ${activeDomains.join(", ")} | Visible options: ${visibleCount} -->`,
    "",
    isId
      ? `# Checklist Diskusi Spesifikasi Proyek (\`specforge\` - ${highestLevel})`
      : `# Project Specification Discussion Checklist (\`specforge\` - ${highestLevel})`,
    "",
    isId
      ? `Dokumen ini sudah disaring otomatis sesuai profil proyek (**${profileInline}**). Gunakan sebagai panduan diskusi antara pemilik proyek dan AI agent sebelum mengisi \`.playbook/PLAYBOOK_FORM.md\` dan mengompilasi panduan di \`${outDir}/\`.`
      : `This checklist is filtered automatically to your active project profile (**${profileInline}**). Use it to guide technical specification discussions between the project owner and AI agent before checking options in \`.playbook/PLAYBOOK_FORM.md\` and compiling guides into \`${outDir}/\`.`,
  ];

  if (warnings.length > 0) {
    lines.push("", isId ? "> **Peringatan Guardrail Cherry-Pick:**" : "> **Cherry-Pick Guardrail Warning:**");
    for (const w of warnings) {
      lines.push(`> - ${w.message}`);
    }
  }

  lines.push(
    "",
    "---",
    "",
    isId
      ? "## Batas Tegas: Dokumen SPEC vs Dokumen `*_GUIDE.md` (Wajib Dipatuhi AI)"
      : "## Strict Boundary: SPEC Documents vs `*_GUIDE.md` Files (Mandatory)",
    "",
  );

  if (isId) {
    lines.push(
      `| Tulis di \`${specDir}/*.md\` (**SPEC = APA & KENAPA**) | Jangan Tulis di SPEC (Sudah Ada di \`${outDir}/*_GUIDE.md\`) |`,
      "|---|---|",
      "| Tujuan produk, ruang lingkup rilis, alur pengguna, dan aturan bisnis spesifik | Aturan coding generik, konvensi framework, atau gaya lint |",
      "| Pilihan stack dan arsitektur yang disepakati beserta **alasan bisnis/teknisnya** | Penjabaran ulang standar keamanan OWASP, pola transaksi DB, atau hygiene Docker |",
      "| Daftar halaman, endpoint, entitas data, peran akses, dan integrasi pihak ketiga | Langkah teknis implementasi migrasi, retry queue, atau setup reverse proxy |",
      "| Target SLA/SLO, metrik bisnis, ambang alert, dan daftar data sensitif (PII) nyata | Checklist pengujian umum, Conventional Commits, atau prosedur CI standar |",
    );
  } else {
    lines.push(
      `| Write in \`${specDir}/*.md\` (**SPEC = WHAT & WHY**) | Do NOT Write in SPEC (Already Covered in \`${outDir}/*_GUIDE.md\`) |`,
      "|---|---|",
      "| Product goals, release scope, user flows, and project-specific business rules | Generic coding style, framework idioms, or lint rules |",
      "| Chosen stack and architectural decisions with **business or technical rationale** | Restating OWASP checklists, ACID transaction patterns, or Docker best practices |",
      "| Concrete pages, API endpoints, data entities, user roles, and third-party APIs | Generic migration syntax, retry-queue boilerplate, or proxy configuration rules |",
      "| Real SLO/SLA targets, business metrics, alert thresholds, and actual PII fields | Standard testing checklists, Conventional Commits, or generic CI steps |",
    );
  }

  lines.push(
    "",
    isId ? "## Instruksi Wajib untuk AI Coding Agent" : "## Mandatory Instructions for AI Coding Agents",
    "",
  );

  if (isId) {
    lines.push(
      "1. **Bahas bertahap, satu kelompok keputusan per giliran:** jangan membanjiri pengguna dengan seluruh pertanyaan sekaligus.",
      "2. **Aturan Edukatif Wajib (jelaskan mengapa ini penting):** setiap kali menawarkan pilihan arsitektur atau trade-off teknis, jelaskan **mengapa keputusan ini penting** dengan bahasa sederhana (dampak nyata ke biaya, keamanan, atau kecepatan pengerjaan) sebelum meminta pengguna memilih.",
      `3. **Tandai status setiap butir di dokumen SPEC:** ${decisionTag} (disepakati dan dikunci), ${proposalTag} (arah sementara yang masih bisa diubah), ${openTag} (butuh konfirmasi tambahan sebelum implementasi).`,
      `4. **Dokumen SPEC aktif untuk level ${highestLevel} (${specDir}/):**`,
      ...specFiles.map((f) => `   - \`${specDir}/${f.targetName}\``),
      ...(highestLevel === "L4" ? ["   - `docs/adr/` (wajib untuk keputusan arsitektur penting)"] : []),
      "5. **Hormati kompatibilitas antar-modul:** perhatikan label *(Syarat: ...)* dan *(Otomatis tambah: ...)* agar kombinasi stack selalu valid.",
    );
  } else {
    lines.push(
      "1. **Discuss incrementally, one decision group per turn:** do not overwhelm the user with every question at once.",
      "2. **Mandatory Educational Rule (explain why this matters):** whenever you present an architectural trade-off or module option, explain **why this decision matters** in plain language (concrete impact on reliability, security, cost, or speed) before asking the user to decide.",
      `3. **Tag every decision in SPEC files:** ${decisionTag} (agreed and locked), ${proposalTag} (working default, still open to change), ${openTag} (needs more input before implementation).`,
      `4. **Active SPEC files for level ${highestLevel} (${specDir}/):**`,
      ...specFiles.map((f) => `   - \`${specDir}/${f.targetName}\``),
      ...(highestLevel === "L4" ? ["   - `docs/adr/` (required for major architectural decisions)"] : []),
      "5. **Respect module compatibility:** check *(Requires: ...)* and *(Auto-includes: ...)* notes so the final stack resolves cleanly.",
    );
  }

  const rootSpecName = highestLevel === "L1" ? PROJECT_BRIEF_FILENAME : PROJECT_SPEC_FILENAME;
  lines.push(
    "",
    "---",
    "",
    isId
      ? `## 0. Konteks Proyek & Profil Aktif (\`${specDir}/${rootSpecName}\`)`
      : `## 0. Project Context & Active Profile (\`${specDir}/${rootSpecName}\`)`,
    "",
    isId
      ? `- **Proyek:** ${profile?.project_name ?? "(isi nama proyek)"}`
      : `- **Project:** ${profile?.project_name ?? "(enter project name)"}`,
    ...(profile?.summary
      ? [isId ? `- **Ringkasan:** ${profile.summary}` : `- **Summary:** ${profile.summary}`]
      : []),
    isId ? `- **Profil:** \`${profileInline}\`` : `- **Profile:** \`${profileInline}\``,
    isId
      ? `- **Domain Aktif (${activeDomains.length}):** ${activeDomains.map((d) => `\`${d}\``).join(", ")}`
      : `- **Active Domains (${activeDomains.length}):** ${activeDomains.map((d) => `\`${d}\``).join(", ")}`,
    "",
    isId
      ? "- [ ] Konfirmasi ulang tujuan utama, pengguna target, dan daftar **Out of Scope** di dokumen SPEC induk."
      : "- [ ] Confirm core goals, target users, and the explicit **Out of Scope** list in the primary SPEC document.",
    ...(highestLevel === "L3" || highestLevel === "L4"
      ? [
          isId
            ? `- [ ] Rinci alur pengguna dan aturan bisnis utama pada \`${specDir}/${FEATURE_SPEC_FILENAME}\`.`
            : `- [ ] Detail core user journeys and business rules in \`${specDir}/${FEATURE_SPEC_FILENAME}\`.`,
        ]
      : []),
  );

  const matchingPresets = catalog.presets.filter(
    (p) => disciplines[p.config.discipline] !== undefined && p.config.level === highestLevel,
  );
  if (matchingPresets.length > 0) {
    lines.push(
      "",
      isId ? "### Referensi Preset Sesuai Level" : "### Matching Level Presets",
      "",
      isId ? "| Preset ID | Domain | Ringkasan |" : "| Preset ID | Domains | Summary |",
      "|---|---|---|",
      ...matchingPresets.map(
        (p) =>
          `| \`${p.config.id}\` | ${p.config.domains.join(", ")} | ${pickText(p.config.description, lang)} |`,
      ),
    );
  }

  let sectionNumber = 1;

  for (const domain of activeDomains) {
    const domainMeta = DOMAIN_META[domain];
    const { label } = getDomainLabel(domain, lang);
    const specLabel = getTargetSpecLabel(domain, highestLevel, unlockedSpecs, specDir, lang);
    const groupLines = renderFilteredGroupsForDomain(catalog, disciplines, domain, highestLevel, lang);
    const questions = DOMAIN_SPEC_QUESTIONS[domain][lang];

    lines.push(
      "",
      "---",
      "",
      `## ${sectionNumber}. ${label} (\`${domain}\` -> \`${domainMeta.guideFile}\` | ${specLabel})`,
      "",
    );
    sectionNumber += 1;

    if (isSpecDomain(domain)) {
      lines.push(
        isId
          ? `### A. Spesifikasi Proyek Konkret (Tulis ke ${specLabel})`
          : `### A. Concrete Project Specification (Write to ${specLabel})`,
      );
      for (const question of questions) {
        lines.push(`- [ ] ${question}`);
      }
      lines.push("");
    } else {
      lines.push(
        isId
          ? `*Domain \`${domain}\` adalah panduan eksekusi murni (\`${getGuideFilename(domain)}\`) tanpa file SPEC terpisah.*`
          : `*Domain \`${domain}\` is a pure execution guide (\`${getGuideFilename(domain)}\`) with no separate SPEC file.*`,
        "",
      );
      for (const question of questions) {
        lines.push(`- [ ] ${question}`);
      }
      lines.push("");
    }

    if (groupLines.length > 0) {
      lines.push(
        isId
          ? "### B. Pilihan Modul Tersaring (Jelaskan *mengapa penting* sebelum mengunci pilihan)"
          : "### B. Filtered Module Options (Explain *why this matters* before locking choices)",
        ...groupLines,
      );
    } else {
      lines.push(
        isId
          ? `*Hanya modul inti \`${domain}/_core\` yang aktif pada level ini (tidak ada opsi tambahan yang perlu dipilih).*`
          : `*Only the core \`${domain}/_core\` module applies at this level (no extra option modules required).*`,
      );
    }
  }

  const bridgeGroupLines = renderFilteredGroupsForDomain(
    catalog,
    disciplines,
    "bridge",
    highestLevel,
    lang,
  );
  if (bridgeGroupLines.length > 0) {
    const { label } = getDomainLabel("bridge", lang);
    lines.push(
      "",
      "---",
      "",
      `## ${sectionNumber}. ${label} (\`bridges\`)`,
      "",
      isId
        ? `### A. Kontrak Lintas-Domain (Catat di \`${specDir}/${rootSpecName}\`)`
        : `### A. Cross-Domain Contracts (Record in \`${specDir}/${rootSpecName}\`)`,
      ...DOMAIN_SPEC_QUESTIONS.bridge[lang].map((q) => `- [ ] ${q}`),
      "",
      isId
        ? "### B. Opsi Bridge Tersaring"
        : "### B. Filtered Bridge Options",
      ...bridgeGroupLines,
    );
    sectionNumber += 1;
  }

  lines.push(
    "",
    "---",
    "",
    isId
      ? `## ${sectionNumber}. Langkah Selanjutnya (Kompilasi Panduan Teknis)`
      : `## ${sectionNumber}. Next Step (Compile Technical Guides)`,
    "",
  );

  if (isId) {
    lines.push(
      `Setelah seluruh keputusan kritis di \`${specDir}/\` berstatus **${decisionTag}**:`,
      "",
      "1. Centang `- [x]` modul yang disepakati pada `.playbook/PLAYBOOK_FORM.md`.",
      "2. Pratinjau tanpa menulis file ke disk:",
      "   ```bash",
      `   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang ${lang} --dry-run`,
      "   ```",
      `3. Kompilasi \`${outDir}/*_GUIDE.md\`, \`AGENTS.md\`, dan \`.playbook/manifest.json\`:`,
      "   ```bash",
      `   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang ${lang}`,
      "   ```",
      "",
    );
  } else {
    lines.push(
      `Once all critical decisions in \`${specDir}/\` are marked **${decisionTag}**:`,
      "",
      "1. Check `- [x]` for your agreed modules in `.playbook/PLAYBOOK_FORM.md`.",
      "2. Preview compatibility and output files without writing to disk:",
      "   ```bash",
      "   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --dry-run",
      "   ```",
      `3. Compile \`${outDir}/*_GUIDE.md\`, \`AGENTS.md\`, and \`.playbook/manifest.json\`:`,
      "   ```bash",
      "   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md",
      "   ```",
      "",
    );
  }

  return lines.join("\n").replace(/\r\n/g, "\n");
}
