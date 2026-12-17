import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { Catalog, LoadedDiscipline } from "./catalog.js";
import { DEFAULT_LANG, pickText, type Lang } from "./i18n.js";
import { getPackagePaths, getWorkspacePaths } from "./paths.js";
import { LEVELS } from "./schema.js";

export interface DiscoveryGuideOptions {
  lang?: Lang;
  templatePath?: string;
}

export interface WriteDiscoveryGuideOptions extends DiscoveryGuideOptions {
  force?: boolean;
}

export interface WriteDiscoveryGuideResult {
  path: string;
  status: "created" | "overwritten" | "skipped";
}

function selectLanguageSection(template: string, lang: Lang): string {
  const langBlockRe = /<!--\s*lang:\s*(en|id)\s*-->([\s\S]*?)<!--\s*\/lang\s*-->/g;
  const blocks = new Map<string, string>();
  let match: RegExpExecArray | null;

  while ((match = langBlockRe.exec(template)) !== null) {
    blocks.set(match[1]!, match[2]!.trim());
  }

  if (blocks.size === 0) {
    return template.trim();
  }

  const selected = blocks.get(lang) ?? blocks.get(DEFAULT_LANG);
  if (!selected) {
    throw new Error(`Discovery template does not contain a section for language "${lang}"`);
  }
  return selected;
}

function renderDisciplineLevelTable(disc: LoadedDiscipline, lang: Lang): string {
  const name = pickText(disc.config.name, lang);
  const description = pickText(disc.config.description, lang);
  const lines: string[] = [
    `#### ${name} (\`${disc.config.id}\`)`,
    "",
    description,
    "",
  ];

  if (disc.config.modes.length > 0) {
    const modePrefix = lang === "id" ? "Mode tersedia" : "Available modes";
    const modeItems = disc.config.modes
      .map(
        (mode) =>
          `\`${mode.id}\` (${mode.min_level}${mode.max_level !== mode.min_level ? `-${mode.max_level}` : ""}: ${pickText(mode.label, lang)})`,
      )
      .join(", ");
    lines.push(`- ${modePrefix}: ${modeItems}`);
  }

  if (disc.config.exposures.length > 0) {
    const expPrefix = lang === "id" ? "Profil paparan (L3+)" : "Exposure profiles (L3+)";
    const expItems = disc.config.exposures
      .map((exp) => `\`${exp.id}\` (${pickText(exp.label, lang)})`)
      .join(", ");
    lines.push(`- ${expPrefix}: ${expItems}`);
  }

  lines.push("");

  if (lang === "id") {
    lines.push("| Level | Definisi Ringkas | Termasuk Default | Batas Keras (Perlu Cherry-Pick / Naik Level) | Dokumen SPEC |");
  } else {
    lines.push("| Level | Binding Summary | Included by Default | Hard Boundaries (Cherry-Pick or Upgrade) | SPEC Documents |");
  }
  lines.push("|---|---|---|---|---|");

  for (const level of LEVELS) {
    const def = disc.config.levels[level];
    const title = pickText(def.title, lang);
    const summary = pickText(def.summary, lang);
    const included = def.included[lang].join("; ");
    const boundaries = def.hard_boundaries[lang].join("; ");
    const specList = def.spec_files.map((f) => `\`${f}\``).join(", ");
    const adrNote = def.requires_adr_dir ? " + `docs/adr/`" : "";
    lines.push(`| **${level}** (${title}) | ${summary} | ${included} | ${boundaries} | ${specList}${adrNote} |`);
  }

  return lines.join("\n");
}

function renderCherryPickSection(catalog: Catalog, lang: Lang): string {
  const blocks: string[] = [];

  for (const disc of catalog.disciplines) {
    const caps = disc.capabilities;
    if (!caps || caps.capabilities.length === 0) {
      continue;
    }

    const discName = pickText(disc.config.name, lang);
    const threshold = caps.guardrail.warning_threshold;
    const lines: string[] = [
      `#### ${discName} (\`${disc.config.id}\`)`,
      "",
      lang === "id"
        ? `Guardrail: memilih >= ${threshold} cherry-pick dari level \`L(n+1)\` memicu peringatan rekomendasi naik ke Base Level \`L(n+1)\`.`
        : `Guardrail: selecting >= ${threshold} cherry-picks from level \`L(n+1)\` triggers a recommendation to upgrade Base Level to \`L(n+1)\`.`,
      "",
    ];

    if (lang === "id") {
      lines.push("| Cherry-Pick ID | Dari -> Base | Manfaat & Mengapa Ini Penting |");
    } else {
      lines.push("| Cherry-Pick ID | From -> Base | Purpose & Why This Matters |");
    }
    lines.push("|---|---|---|");

    for (const bundle of caps.capabilities) {
      const bases = bundle.allowed_base_levels.join(", ");
      const title = pickText(bundle.title, lang);
      const desc = pickText(bundle.description, lang);
      const why = pickText(bundle.why_it_matters, lang);
      lines.push(`| \`${bundle.id}\` (${title}) | ${bundle.from_level} -> ${bases} | ${desc} ${why} |`);
    }

    blocks.push(lines.join("\n"));
  }

  if (blocks.length === 0) {
    return lang === "id"
      ? "*(Belum ada kemampuan cherry-pick terdaftar pada katalog ini.)*"
      : "*(No cherry-pick capabilities are registered in this catalog.)*";
  }

  return blocks.join("\n\n");
}

export function generateDiscoveryGuide(
  catalog: Catalog,
  options: DiscoveryGuideOptions = {},
): string {
  const lang = options.lang ?? DEFAULT_LANG;
  const templatePath =
    options.templatePath ?? join(getPackagePaths().templatesDir, "DISCOVERY_GUIDE.md.tmpl");
  const rawTemplate = readFileSync(templatePath, "utf8").replace(/\r\n/g, "\n");
  const template = selectLanguageSection(rawTemplate, lang);

  const availableDisciplines =
    catalog.disciplines.length > 0
      ? catalog.disciplines
          .map((disc) => `\`${disc.config.id}\` (${pickText(disc.config.name, lang)})`)
          .join(", ")
      : lang === "id"
        ? "belum ada disiplin terdaftar"
        : "no disciplines registered";

  const disciplineTables =
    catalog.disciplines.length > 0
      ? catalog.disciplines.map((disc) => renderDisciplineLevelTable(disc, lang)).join("\n\n")
      : lang === "id"
        ? "*(Belum ada definisi disiplin di katalog ini.)*"
        : "*(No discipline definitions found in this catalog.)*";

  const cherryPickSection = renderCherryPickSection(catalog, lang);

  const replacements: Record<string, string> = {
    "{{CATALOG_VERSION}}": catalog.version,
    "{{LANG}}": lang,
    "{{AVAILABLE_DISCIPLINES}}": availableDisciplines,
    "{{DISCIPLINE_LEVEL_TABLES}}": disciplineTables,
    "{{CHERRY_PICK_SECTION}}": cherryPickSection,
  };

  let rendered = template;
  for (const [token, value] of Object.entries(replacements)) {
    rendered = rendered.split(token).join(value);
  }

  return rendered.endsWith("\n") ? rendered : `${rendered}\n`;
}

export function writeDiscoveryGuide(
  projectRoot: string,
  catalog: Catalog,
  options: WriteDiscoveryGuideOptions = {},
): WriteDiscoveryGuideResult {
  const { discoveryGuidePath } = getWorkspacePaths(resolve(projectRoot));
  const existed = existsSync(discoveryGuidePath);

  if (existed && !options.force) {
    return { path: discoveryGuidePath, status: "skipped" };
  }

  const content = generateDiscoveryGuide(catalog, options);
  mkdirSync(dirname(discoveryGuidePath), { recursive: true });
  writeFileSync(discoveryGuidePath, content, "utf8");

  return {
    path: discoveryGuidePath,
    status: existed ? "overwritten" : "created",
  };
}
