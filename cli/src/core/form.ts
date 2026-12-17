import { readFileSync } from "node:fs";
import yaml from "js-yaml";
import { z } from "zod";
import type { Catalog, DisciplinesSelectionMap } from "./catalog.js";
import { normalizeOutDir } from "./generators.js";
import {
  DOMAIN_META,
  DOMAIN_SECTION_ORDER,
  formatRequirementLabel,
  getDomainLabel,
  getGroupMeta,
  sortGroupNames,
} from "./groups.js";
import { DEFAULT_LANG, pickText, type Lang } from "./i18n.js";
import type { ParsedModule } from "./parser.js";
import {
  DOMAINS,
  DisciplineProfileEntrySchema,
  DomainSchema,
  LangSchema,
  LevelSchema,
  SafeRelativeDirSchema,
  compareLevels,
  type DisciplineProfileEntry,
  type Domain,
  type Level,
  type ModuleDomain,
  type ProfileConfig,
} from "./schema.js";
import {
  collectCherryPickWarnings,
  deriveProfileDomains,
  getHighestProfileLevel,
} from "./spec-checklist.js";
import { normalizeSpecDir } from "./spec-templates.js";

export interface FormGenerationOptions {
  profile?: ProfileConfig;
  disciplines?: DisciplinesSelectionMap;
  domains?: readonly Domain[];
  selectedModules?: readonly string[];
  presetId?: string | null;
  outDir?: string;
  specDir?: string;
  lang?: Lang;
}

export interface ParsedFormConfig {
  format: "md" | "yaml";
  lang?: Lang;
  preset: string | null;
  disciplines?: Record<string, DisciplineProfileEntry>;
  domains: Domain[];
  modules: string[];
  outDir?: string;
  specDir?: string;
}

const YamlFormConfigSchema = z
  .object({
    lang: LangSchema.optional(),
    preset: z.string().trim().nullable().optional(),
    disciplines: z.record(z.string().min(1), DisciplineProfileEntrySchema).optional(),
    domains: z.array(DomainSchema).optional(),
    modules: z.array(z.string().trim().min(1)).optional(),
    out_dir: SafeRelativeDirSchema.optional(),
    outDir: SafeRelativeDirSchema.optional(),
    spec_dir: SafeRelativeDirSchema.optional(),
    specDir: SafeRelativeDirSchema.optional(),
  })
  .strict();

interface ResolvedFormState {
  lang: Lang;
  preset: string | null;
  disciplines: Record<string, DisciplineProfileEntry>;
  domains: Domain[];
  checkedDomains: Set<Domain>;
  checkedModules: Set<string>;
  outDir: string;
  specDir: string;
  highestLevel: Level;
}

function normalizeDisciplinesRecord(
  input: DisciplinesSelectionMap,
): Record<string, DisciplineProfileEntry> {
  const result: Record<string, DisciplineProfileEntry> = {};
  for (const id of Object.keys(input).sort((a, b) => a.localeCompare(b, "en"))) {
    const entry = input[id]!;
    result[id] = {
      level: entry.level,
      ...(entry.mode !== undefined ? { mode: entry.mode } : {}),
      ...(entry.exposure !== undefined ? { exposure: entry.exposure } : {}),
      cherry_picks: Array.from(new Set(entry.cherry_picks ?? [])),
    };
  }
  return result;
}

function buildStandaloneDisciplines(catalog: Catalog): Record<string, DisciplineProfileEntry> {
  if (catalog.disciplines.length === 0) {
    return { web: { level: "L4", mode: "fullstack", cherry_picks: [] } };
  }
  const result: Record<string, DisciplineProfileEntry> = {};
  for (const disc of catalog.disciplines) {
    result[disc.config.id] = {
      level: "L4",
      ...(disc.config.levels.L4.default_mode ? { mode: disc.config.levels.L4.default_mode } : {}),
      cherry_picks: [],
    };
  }
  return result;
}

function collectAutoSelectedCherryPickModules(
  catalog: Catalog,
  disciplines: Record<string, DisciplineProfileEntry>,
): string[] {
  const autoModules: string[] = [];
  for (const [discId, entry] of Object.entries(disciplines)) {
    for (const cpId of entry.cherry_picks) {
      const bundle = catalog.getCapabilityBundle(discId, cpId);
      if (!bundle || !bundle.allowed_base_levels.includes(entry.level)) {
        continue;
      }
      autoModules.push(...bundle.auto_select_modules);
    }
  }
  return autoModules;
}

function resolveFormState(catalog: Catalog, options: FormGenerationOptions): ResolvedFormState {
  const profile = options.profile;
  const lang = options.lang ?? profile?.lang ?? DEFAULT_LANG;
  const outDir = normalizeOutDir(options.outDir ?? profile?.out_dir ?? "docs/guide");
  const specDir = normalizeSpecDir(options.specDir ?? profile?.spec_dir ?? "docs/spec");

  if (options.presetId) {
    const preset = catalog.getPreset(options.presetId);
    if (!preset) {
      const available = catalog.presets.map((p) => p.config.id).join(", ") || "(none)";
      throw new Error(`Unknown preset "${options.presetId}". Available presets: ${available}`);
    }

    const disciplines = options.disciplines
      ? normalizeDisciplinesRecord(options.disciplines)
      : profile
        ? normalizeDisciplinesRecord(profile.disciplines)
        : {
            [preset.config.discipline]: {
              level: preset.config.level,
              ...(preset.config.mode ? { mode: preset.config.mode } : {}),
              ...(preset.config.exposure ? { exposure: preset.config.exposure } : {}),
              cherry_picks: [...preset.config.cherry_picks],
            },
          };

    const domains = deriveProfileDomains(
      catalog,
      disciplines,
      options.domains ?? preset.config.domains,
    );
    const autoModules = collectAutoSelectedCherryPickModules(catalog, disciplines);

    return {
      lang,
      preset: preset.config.id,
      disciplines,
      domains,
      checkedDomains: new Set<Domain>(domains),
      checkedModules: new Set<string>([
        ...preset.config.modules,
        ...autoModules,
        ...(options.selectedModules ?? []),
      ]),
      outDir,
      specDir,
      highestLevel: getHighestProfileLevel(disciplines),
    };
  }

  const rawDisciplines = options.disciplines ?? profile?.disciplines;
  const disciplines = rawDisciplines
    ? normalizeDisciplinesRecord(rawDisciplines)
    : buildStandaloneDisciplines(catalog);

  const domains = rawDisciplines
    ? deriveProfileDomains(catalog, disciplines, options.domains)
    : options.domains && options.domains.length > 0
      ? DOMAINS.filter((d) => options.domains!.includes(d))
      : [...DOMAINS];

  const autoModules = collectAutoSelectedCherryPickModules(catalog, disciplines);

  return {
    lang,
    preset: null,
    disciplines,
    domains,
    checkedDomains: new Set<Domain>(domains),
    checkedModules: new Set<string>([...autoModules, ...(options.selectedModules ?? [])]),
    outDir,
    specDir,
    highestLevel: getHighestProfileLevel(disciplines),
  };
}

function formatModuleNotes(mod: ParsedModule, baseLevel: Level, lang: Lang): string {
  const notes: string[] = [];
  if (compareLevels(mod.frontmatter.min_level, baseLevel) > 0) {
    notes.push(
      lang === "id"
        ? `Cherry-pick ${mod.frontmatter.min_level}`
        : `Cherry-pick ${mod.frontmatter.min_level}`,
    );
  }
  if (mod.frontmatter.requires.length > 0) {
    const label = lang === "id" ? "Syarat" : "Requires";
    notes.push(
      `${label}: ${mod.frontmatter.requires.map((ref) => formatRequirementLabel(ref, lang)).join(", ")}`,
    );
  }
  if (mod.frontmatter.auto_include.length > 0) {
    const label = lang === "id" ? "Otomatis tambah" : "Auto-includes";
    notes.push(`${label}: ${mod.frontmatter.auto_include.map((id) => `\`${id}\``).join(", ")}`);
  }
  return notes.length > 0 ? ` *(${notes.join(" | ")})*` : "";
}

function formatDisciplinesCompact(disciplines: Record<string, DisciplineProfileEntry>): string {
  return Object.entries(disciplines)
    .sort(([a], [b]) => a.localeCompare(b, "en"))
    .map(([id, entry]) => {
      const parts = [id, entry.level];
      if (entry.mode) parts.push(`mode=${entry.mode}`);
      if (entry.exposure) parts.push(`exposure=${entry.exposure}`);
      if (entry.cherry_picks.length > 0) {
        parts.push(`cherry_picks=${entry.cherry_picks.join("+")}`);
      }
      return parts.join(":");
    })
    .join("; ");
}

function parseDisciplinesCompact(raw: string): Record<string, DisciplineProfileEntry> {
  const result: Record<string, DisciplineProfileEntry> = {};
  const chunks = raw
    .split(";")
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  for (const chunk of chunks) {
    const tokens = chunk.split(":").map((t) => t.trim());
    const discId = tokens[0];
    const levelToken = tokens[1];
    if (!discId || !levelToken) {
      continue;
    }
    const levelParsed = LevelSchema.safeParse(levelToken.toUpperCase());
    if (!levelParsed.success) {
      throw new Error(`Invalid level "${levelToken}" in disciplines setting "${chunk}"`);
    }

    let mode: string | undefined;
    let exposure: string | undefined;
    let cherryPicks: string[] = [];

    for (const token of tokens.slice(2)) {
      if (token.startsWith("mode=")) {
        const val = token.slice("mode=".length).trim();
        if (val) mode = val;
      } else if (token.startsWith("exposure=")) {
        const val = token.slice("exposure=".length).trim();
        if (val) exposure = val;
      } else if (token.startsWith("cherry_picks=")) {
        const val = token.slice("cherry_picks=".length).trim();
        cherryPicks = val
          .split("+")
          .map((item) => item.trim())
          .filter(Boolean);
      }
    }

    result[discId] = {
      level: levelParsed.data,
      ...(mode ? { mode } : {}),
      ...(exposure ? { exposure } : {}),
      cherry_picks: cherryPicks,
    };
  }

  return result;
}

function getVisibleGroupsForDomain(
  catalog: Catalog,
  disciplines: Record<string, DisciplineProfileEntry>,
  domain: ModuleDomain,
): Array<{ group: string; mods: ParsedModule[] }> {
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
  return groupNames
    .map((group) => ({
      group,
      mods: visible.filter((m) => m.frontmatter.group === group),
    }))
    .filter((entry) => entry.mods.length > 0);
}

export function generateMarkdownForm(
  catalog: Catalog,
  options: FormGenerationOptions = {},
): string {
  const state = resolveFormState(catalog, options);
  const { lang, disciplines, domains, checkedDomains, checkedModules, outDir, specDir, preset } =
    state;
  const isId = lang === "id";
  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);

  const discEntries = Object.entries(disciplines);
  const primaryDisc = discEntries[0]!;
  const isSingleDiscipline = discEntries.length === 1;

  const lines: string[] = [
    `<!-- specforge-form:md | catalog v${catalog.version} | lang: ${lang} -->`,
    `<!-- Filtered to profile: ${formatDisciplinesCompact(disciplines)} | Active domains: ${domains.join(", ")} -->`,
    "",
    isId
      ? "# Formulir Pemilihan Modul Playbook (`specforge`)"
      : "# Playbook Module Selection Form (`specforge`)",
    "",
    isId
      ? `Formulir ini disaring sesuai profil proyek Anda. Centang pilihan yang telah disepakati di \`${specDir}/\`, lalu kompilasi panduan ke \`${outDir}/\`.`
      : `This form is filtered to your project profile. Check the options agreed in \`${specDir}/\`, then compile your guides into \`${outDir}/\`.`,
  ];

  if (warnings.length > 0) {
    lines.push("", isId ? "> **Peringatan Guardrail Cherry-Pick:**" : "> **Cherry-Pick Guardrail Warning:**");
    for (const w of warnings) {
      lines.push(`> - ${w.message}`);
    }
  }

  lines.push(
    "",
    isId ? "## Cara Menggunakan Formulir Ini" : "## How to Use This Form",
    "",
    ...(isId
      ? [
          "1. Verifikasi **Domain Aktif** dan centang opsi modul dengan mengubah `- [ ]` menjadi `- [x]`.",
          "2. Pratinjau kompatibilitas dan daftar file tanpa menulis ke disk:",
          "   ```bash",
          `   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang ${lang} --dry-run`,
          "   ```",
          "3. Kompilasi panduan final ke proyek:",
          "   ```bash",
          `   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang ${lang}`,
          "   ```",
        ]
      : [
          "1. Verify **Active Domains** and check agreed options by changing `- [ ]` to `- [x]`.",
          "2. Preview compatibility and output files without writing to disk:",
          "   ```bash",
          "   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --dry-run",
          "   ```",
          "3. Compile the final guides into your project:",
          "   ```bash",
          "   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md",
          "   ```",
        ]),
    "",
    "---",
    "",
    isId ? "## Pengaturan Proyek" : "## Project Settings",
    "",
    isId
      ? "Ubah nilai di dalam tanda backtick jika perlu:"
      : "Edit values inside backticks if needed:",
    "",
    `- lang: \`${lang}\``,
    `- out_dir: \`${outDir}\``,
    `- spec_dir: \`${specDir}\``,
    `- preset: \`${preset ?? ""}\``,
  );

  if (isSingleDiscipline) {
    const [discId, entry] = primaryDisc;
    lines.push(
      `- discipline: \`${discId}\``,
      `- level: \`${entry.level}\``,
      `- mode: \`${entry.mode ?? ""}\``,
      `- exposure: \`${entry.exposure ?? ""}\``,
      `- cherry_picks: \`${entry.cherry_picks.join(", ")}\``,
    );
  } else {
    lines.push(`- disciplines: \`${formatDisciplinesCompact(disciplines)}\``);
  }

  const relevantPresets = catalog.presets.filter((p) => disciplines[p.config.discipline] !== undefined);
  if (relevantPresets.length > 0) {
    lines.push(
      "",
      "---",
      "",
      isId ? "## Referensi Preset Cepat" : "## Quick Preset Reference",
      "",
      isId ? "| Preset ID | Level | Domain | Ringkasan |" : "| Preset ID | Level | Domains | Summary |",
      "|---|---|---|---|",
      ...relevantPresets.map(
        (p) =>
          `| \`${p.config.id}\` | ${p.config.level} | ${p.config.domains.join(", ")} | ${pickText(p.config.description, lang)} |`,
      ),
    );
  }

  lines.push(
    "",
    "---",
    "",
    isId ? "## Domain Aktif" : "## Active Domains",
    "",
    isId
      ? "Modul `_core` dan delta disiplin untuk setiap domain aktif otomatis disertakan saat kompilasi."
      : "The `_core` module and discipline delta for each active domain are included automatically during compilation.",
    "",
  );

  for (const domain of domains) {
    const meta = DOMAIN_META[domain];
    const { label, hint, description } = getDomainLabel(domain, lang);
    const mark = checkedDomains.has(domain) ? "x" : " ";
    const specNote = meta.specFile
      ? ` + \`${meta.specFile}\``
      : isId
        ? " *(panduan murni)*"
        : " *(pure guide)*";
    lines.push(`- [${mark}] \`${domain}\` **${label}** (\`${hint}\`${specNote}): ${description}`);
  }

  const activeDomainSet = new Set<Domain>(domains);
  let sectionNum = 1;

  for (const domain of DOMAIN_SECTION_ORDER) {
    if (domain !== "bridge" && !activeDomainSet.has(domain)) {
      continue;
    }

    const groups = getVisibleGroupsForDomain(catalog, disciplines, domain);
    if (groups.length === 0) {
      continue;
    }

    const domainMeta = DOMAIN_META[domain];
    const { label } = getDomainLabel(domain, lang);
    lines.push("", "---", "", `## ${sectionNum}. ${label}`, "");
    sectionNum += 1;

    if (domain === "bridge") {
      lines.push(
        isId
          ? "Modul `bridges/conventions/_core` otomatis disertakan ketika minimal satu bridge dipilih."
          : "Module `bridges/conventions/_core` is automatically included whenever at least one bridge is active.",
      );
    } else {
      lines.push(
        isId
          ? `Modul wajib \`${domain}/_core\` otomatis ikut saat domain \`${domain}\` aktif. Output: \`${domainMeta.guideFile}\`.`
          : `Core module \`${domain}/_core\` is included automatically when \`${domain}\` is active. Output: \`${domainMeta.guideFile}\`.`,
      );
    }

    for (const { group, mods } of groups) {
      const groupMeta = getGroupMeta(domain, group, lang);
      const modeLabel = groupMeta.multiple
        ? isId
          ? "Pilih 0 atau lebih"
          : "Select 0 or more"
        : isId
          ? "Pilih 1"
          : "Select 1";
      lines.push("", `### ${groupMeta.title} (${modeLabel})`, "", groupMeta.description, "");

      for (const mod of mods) {
        const mark = checkedModules.has(mod.frontmatter.id) ? "x" : " ";
        const notes = formatModuleNotes(mod, state.highestLevel, lang);
        lines.push(
          `- [${mark}] \`${mod.frontmatter.id}\` **${mod.frontmatter.title}**: ${mod.frontmatter.description}${notes}`,
        );
      }
    }
  }

  lines.push(
    "",
    "---",
    "",
    isId ? "## Catatan Diskusi (Opsional)" : "## Discussion Notes (Optional)",
    "",
    isId
      ? "Bagian ini diabaikan oleh CLI. Catat pengecualian khusus untuk `AGENTS.md` jika ada."
      : "This section is ignored by the CLI. Record any project-specific exceptions for `AGENTS.md` here.",
    "",
  );

  return lines.join("\n").replace(/\r\n/g, "\n");
}

export function generateYamlForm(
  catalog: Catalog,
  options: FormGenerationOptions = {},
): string {
  const state = resolveFormState(catalog, options);
  const { lang, disciplines, domains, checkedDomains, checkedModules, outDir, specDir, preset } =
    state;
  const isId = lang === "id";
  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);

  const lines: string[] = [
    `# specforge-form:yaml | catalog v${catalog.version} | lang: ${lang}`,
    isId
      ? "# Hapus tanda komentar (#) pada modul yang ingin dipakai, lalu jalankan:"
      : "# Uncomment the modules you want to enable, then run:",
    `#   pnpm dlx github:Ardiyanto24/specforge init --config playbook.form.yaml --lang ${lang} --dry-run`,
    `#   pnpm dlx github:Ardiyanto24/specforge init --config playbook.form.yaml --lang ${lang}`,
  ];

  if (warnings.length > 0) {
    lines.push("#");
    for (const w of warnings) {
      lines.push(`# WARNING: ${w.message}`);
    }
  }

  lines.push(
    "",
    `lang: ${lang}`,
    `out_dir: ${outDir}`,
    `spec_dir: ${specDir}`,
    `preset: ${preset ?? "null"}`,
    "",
    "disciplines:",
  );

  for (const [discId, entry] of Object.entries(disciplines)) {
    lines.push(`  ${discId}:`);
    lines.push(`    level: ${entry.level}`);
    if (entry.mode) {
      lines.push(`    mode: ${entry.mode}`);
    }
    if (entry.exposure) {
      lines.push(`    exposure: ${entry.exposure}`);
    }
    if (entry.cherry_picks.length > 0) {
      lines.push("    cherry_picks:");
      for (const cp of entry.cherry_picks) {
        lines.push(`      - ${cp}`);
      }
    } else {
      lines.push("    cherry_picks: []");
    }
  }

  lines.push("", "domains:");
  for (const domain of domains) {
    const prefix = checkedDomains.has(domain) ? "  - " : "  # - ";
    const { hint } = getDomainLabel(domain, lang);
    lines.push(`${prefix}${domain} # ${hint}`);
  }

  const activeDomainSet = new Set<Domain>(domains);
  const moduleLines: string[] = [];

  for (const domain of DOMAIN_SECTION_ORDER) {
    if (domain !== "bridge" && !activeDomainSet.has(domain)) {
      continue;
    }

    const groups = getVisibleGroupsForDomain(catalog, disciplines, domain);
    if (groups.length === 0) {
      continue;
    }

    const { label } = getDomainLabel(domain, lang);
    moduleLines.push("", `  # === ${label} ===`);

    for (const { group, mods } of groups) {
      const groupMeta = getGroupMeta(domain, group, lang);
      const modeLabel = groupMeta.multiple
        ? "multi-select"
        : isId
          ? "pilih 1"
          : "select 1";
      moduleLines.push(`  # ${groupMeta.title} (${modeLabel})`);

      for (const mod of mods) {
        const prefix = checkedModules.has(mod.frontmatter.id) ? "  - " : "  # - ";
        const reqSuffix =
          mod.frontmatter.requires.length > 0
            ? ` [${isId ? "syarat" : "requires"}: ${mod.frontmatter.requires.join(", ")}]`
            : "";
        moduleLines.push(`${prefix}${mod.frontmatter.id} # ${mod.frontmatter.title}${reqSuffix}`);
      }
    }
  }

  if (checkedModules.size === 0) {
    lines.push("", "modules: []", ...moduleLines);
  } else {
    lines.push("", "modules:", ...moduleLines);
  }

  lines.push("");
  return lines.join("\n").replace(/\r\n/g, "\n");
}

function stripFencedCodeBlocks(content: string): string {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inFence = false;
  for (const line of lines) {
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence) {
      out.push(line);
    }
  }
  return out.join("\n");
}

function parseMarkdownForm(content: string, sourceLabel: string): ParsedFormConfig {
  const cleaned = stripFencedCodeBlocks(content);
  const lines = cleaned.split("\n");

  let lang: Lang | undefined;
  let outDir: string | undefined;
  let specDir: string | undefined;
  let preset: string | null = null;
  let singleDiscipline: string | undefined;
  let singleLevel: Level | undefined;
  let singleMode: string | undefined;
  let singleExposure: string | undefined;
  let singleCherryPicks: string[] = [];
  let compactDisciplines: Record<string, DisciplineProfileEntry> | undefined;

  const domains: Domain[] = [];
  const modules: string[] = [];
  const domainSet = new Set<string>(DOMAINS);

  const settingRe =
    /^-\s+(lang|out_dir|spec_dir|preset|discipline|disciplines|level|mode|exposure|cherry_picks)\s*:\s*`([^`]*)`/i;
  const checkedItemRe = /^-\s+\[[xX]\]\s+`([^`]+)`/;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    const settingMatch = settingRe.exec(line);
    if (settingMatch) {
      const key = settingMatch[1]!.toLowerCase();
      const value = settingMatch[2]!.trim();
      if (key === "lang" && value.length > 0) {
        const parsed = LangSchema.safeParse(value.toLowerCase());
        if (!parsed.success) {
          throw new Error(`Invalid lang "${value}" in ${sourceLabel}`);
        }
        lang = parsed.data;
      } else if (key === "out_dir" && value.length > 0) {
        outDir = normalizeOutDir(value);
      } else if (key === "spec_dir" && value.length > 0) {
        specDir = normalizeSpecDir(value);
      } else if (key === "preset" && value.length > 0 && value.toLowerCase() !== "null") {
        preset = value;
      } else if (key === "discipline" && value.length > 0) {
        singleDiscipline = value;
      } else if (key === "level" && value.length > 0) {
        const parsed = LevelSchema.safeParse(value.toUpperCase());
        if (!parsed.success) {
          throw new Error(`Invalid level "${value}" in ${sourceLabel}`);
        }
        singleLevel = parsed.data;
      } else if (key === "mode" && value.length > 0) {
        singleMode = value;
      } else if (key === "exposure" && value.length > 0) {
        singleExposure = value;
      } else if (key === "cherry_picks") {
        singleCherryPicks = value
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item.length > 0 && item.toLowerCase() !== "none");
      } else if (key === "disciplines" && value.length > 0) {
        compactDisciplines = parseDisciplinesCompact(value);
      }
      continue;
    }

    const checkMatch = checkedItemRe.exec(line);
    if (checkMatch) {
      const token = checkMatch[1]!.trim();
      if (domainSet.has(token)) {
        if (!domains.includes(token as Domain)) {
          domains.push(token as Domain);
        }
      } else if (token.includes("/")) {
        if (!modules.includes(token)) {
          modules.push(token);
        }
      }
    }
  }

  let disciplines: Record<string, DisciplineProfileEntry> | undefined = compactDisciplines;
  if (!disciplines && singleDiscipline && singleLevel) {
    disciplines = {
      [singleDiscipline]: {
        level: singleLevel,
        ...(singleMode ? { mode: singleMode } : {}),
        ...(singleExposure ? { exposure: singleExposure } : {}),
        cherry_picks: singleCherryPicks,
      },
    };
  }

  if (domains.length === 0 && !preset) {
    throw new Error(
      `Markdown form ${sourceLabel} has no checked domains (- [x] \`domain\`) and no preset.`,
    );
  }

  return {
    format: "md",
    ...(lang ? { lang } : {}),
    preset,
    ...(disciplines ? { disciplines } : {}),
    domains,
    modules,
    ...(outDir ? { outDir } : {}),
    ...(specDir ? { specDir } : {}),
  };
}

function parseYamlForm(content: string, sourceLabel: string): ParsedFormConfig {
  let raw: unknown;
  try {
    raw = yaml.load(content);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse YAML in ${sourceLabel}: ${msg}`);
  }

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`Form file ${sourceLabel} must contain a valid YAML mapping.`);
  }

  const parsed = YamlFormConfigSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid YAML form in ${sourceLabel}: ${issues}`);
  }

  const data = parsed.data;
  const preset = data.preset && data.preset.length > 0 ? data.preset : null;
  const domains = data.domains ?? [];
  const modules = data.modules ?? [];

  if (domains.length === 0 && !preset) {
    throw new Error(
      `YAML form ${sourceLabel} must declare at least one entry in "domains" or set "preset".`,
    );
  }

  const rawOutDir = data.out_dir ?? data.outDir;
  const rawSpecDir = data.spec_dir ?? data.specDir;

  return {
    format: "yaml",
    ...(data.lang ? { lang: data.lang } : {}),
    preset,
    ...(data.disciplines ? { disciplines: data.disciplines } : {}),
    domains,
    modules,
    ...(rawOutDir ? { outDir: normalizeOutDir(rawOutDir) } : {}),
    ...(rawSpecDir ? { specDir: normalizeSpecDir(rawSpecDir) } : {}),
  };
}

export function parseFormConfig(filePath: string, content: string): ParsedFormConfig {
  const lower = filePath.toLowerCase();
  const isMd =
    lower.endsWith(".md") ||
    lower.endsWith(".markdown") ||
    content.includes("specforge-form:md");

  if (isMd) {
    return parseMarkdownForm(content, filePath);
  }
  return parseYamlForm(content, filePath);
}

export function parseFormFile(filePath: string): ParsedFormConfig {
  const content = readFileSync(filePath, "utf8");
  return parseFormConfig(filePath, content);
}
