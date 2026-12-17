import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, isAbsolute, join, relative, resolve } from "node:path";
import type { Catalog } from "./catalog.js";
import { DOMAIN_META, getDomainLabel } from "./groups.js";
import { DEFAULT_LANG, type Lang } from "./i18n.js";
import {
  getDisciplineDir,
  normalizeContainedRelativeDir,
  resolveContainedDir,
} from "./paths.js";
import {
  FEATURE_SPEC_FILENAME,
  PROJECT_BRIEF_FILENAME,
  PROJECT_SPEC_FILENAME,
  SPEC_DOMAINS,
  getSpecFilename,
  isSpecDomain,
  type Domain,
  type Level,
  type SpecDomain,
} from "./schema.js";

export const PROJECT_SPEC_L2_TEMPLATE = "PROJECT_SPEC_L2.md.tmpl";

export interface WriteSpecTemplatesOptions {
  projectRoot: string;
  catalog?: Catalog;
  discipline?: string;
  level: Level;
  domains?: readonly Domain[];
  cherryPicks?: readonly string[];
  lang?: Lang;
  specDir?: string;
  outDir?: string;
  adrDir?: string;
  projectName?: string;
  force?: boolean;
  templatesDir?: string;
}

export interface SpecTemplateWriteResult {
  specDirPath: string;
  adrDirPath: string | null;
  created: string[];
  overwritten: string[];
  skipped: string[];
}

export interface SpecFileEntry {
  templateName: string;
  targetName: string;
}

export function normalizeSpecDir(specDir?: string): string {
  return normalizeContainedRelativeDir(specDir, "docs/spec", "spec_dir");
}

function normalizeRelativeDir(dir: string | undefined, fallback: string, label: string): string {
  return normalizeContainedRelativeDir(dir, fallback, label);
}

function renderTemplate(raw: string, replacements: Record<string, string>): string {
  let rendered = raw.replace(/\r\n/g, "\n");
  for (const [token, value] of Object.entries(replacements)) {
    rendered = rendered.split(token).join(value);
  }
  return rendered.endsWith("\n") ? rendered : `${rendered}\n`;
}

export function resolveActiveSpecDomains(domains?: readonly Domain[]): SpecDomain[] {
  if (!domains || domains.length === 0) {
    return [...SPEC_DOMAINS];
  }
  const activeSet = new Set<Domain>(domains);
  return SPEC_DOMAINS.filter((d) => activeSet.has(d) && isSpecDomain(d));
}

export function resolveSpecTemplateFiles(input: {
  level: Level;
  domains?: readonly Domain[];
  cherryPicks?: readonly string[];
  catalog?: Catalog;
  discipline?: string;
}): SpecFileEntry[] {
  const { level, domains, cherryPicks = [], catalog, discipline = "web" } = input;
  const entries: SpecFileEntry[] = [];
  const seenTargets = new Set<string>();

  const pushEntry = (templateName: string, targetName: string): void => {
    if (seenTargets.has(targetName)) {
      return;
    }
    seenTargets.add(targetName);
    entries.push({ templateName, targetName });
  };

  if (level === "L1") {
    pushEntry(`${PROJECT_BRIEF_FILENAME}.tmpl`, PROJECT_BRIEF_FILENAME);
  } else if (level === "L2") {
    pushEntry(PROJECT_SPEC_L2_TEMPLATE, PROJECT_SPEC_FILENAME);
  } else {
    pushEntry(`${PROJECT_SPEC_FILENAME}.tmpl`, PROJECT_SPEC_FILENAME);
    pushEntry(`${FEATURE_SPEC_FILENAME}.tmpl`, FEATURE_SPEC_FILENAME);
    for (const domain of resolveActiveSpecDomains(domains)) {
      const filename = getSpecFilename(domain);
      pushEntry(`${filename}.tmpl`, filename);
    }
  }

  if (catalog && cherryPicks.length > 0) {
    for (const cpId of cherryPicks) {
      const bundle = catalog.getCapabilityBundle(discipline, cpId);
      if (!bundle) {
        continue;
      }
      for (const specFile of bundle.unlock_spec_files) {
        pushEntry(`${specFile}.tmpl`, specFile);
      }
    }
  }

  return entries;
}

function renderAdrReadme(projectName: string, lang: Lang): string {
  if (lang === "id") {
    return [
      `# Architecture Decision Records (ADR) - ${projectName}`,
      "",
      "Direktori ini menyimpan Architecture Decision Records (ADR) wajib untuk proyek Level 4.",
      "",
      "## Konvensi Penamaan",
      "",
      "- Gunakan nomor berurutan: `ADR-001-<slug>.md`, `ADR-002-<slug>.md`, dst.",
      "- Siklus status: `Proposed` -> `Accepted` -> `Superseded by ADR-XXX` / `Deprecated`.",
      "- Jangan menghapus ADR lama; buat ADR baru yang menggantikannya agar konteks historis tetap terjaga.",
      "",
    ].join("\n");
  }

  return [
    `# Architecture Decision Records (ADR) - ${projectName}`,
    "",
    "This directory stores Architecture Decision Records (ADRs) required for Level 4 projects.",
    "",
    "## Naming Convention",
    "",
    "- Use sequential numbering: `ADR-001-<slug>.md`, `ADR-002-<slug>.md`, etc.",
    "- Lifecycle status: `Proposed` -> `Accepted` -> `Superseded by ADR-XXX` / `Deprecated`.",
    "- Never delete old ADRs; write a new ADR that supersedes the previous decision to preserve context.",
    "",
  ].join("\n");
}

function resolveTemplatesLangDir(options: WriteSpecTemplatesOptions, lang: Lang): string {
  if (options.templatesDir) {
    return join(resolve(options.templatesDir), lang);
  }
  const discipline = options.discipline ?? "web";
  const loadedDisc = options.catalog?.getDiscipline(discipline);
  if (loadedDisc) {
    return join(loadedDisc.specTemplatesDir, lang);
  }
  return join(getDisciplineDir(discipline), "templates", "spec", lang);
}

export function writeSpecTemplates(options: WriteSpecTemplatesOptions): SpecTemplateWriteResult {
  const resolvedRoot = resolve(options.projectRoot);
  const lang = options.lang ?? DEFAULT_LANG;
  const discipline = options.discipline ?? "web";
  const { relativeDir: specDir, absolutePath: specDirPath } = resolveContainedDir(
    resolvedRoot,
    options.specDir,
    "docs/spec",
    "spec_dir",
  );
  const outDir = normalizeRelativeDir(options.outDir, "docs/guide", "out_dir");
  const projectName = options.projectName ?? basename(resolvedRoot);
  const templatesLangDir = resolveTemplatesLangDir(options, lang);

  const activeSpecDomains = resolveActiveSpecDomains(options.domains);
  const specIndexLinks = activeSpecDomains
    .map((domain) => {
      const specFile = getSpecFilename(domain);
      const guideFile = DOMAIN_META[domain].guideFile;
      const { label } = getDomainLabel(domain, lang);
      return `- [${specFile}](./${specFile}) <-> \`${outDir}/${guideFile}\` (${label})`;
    })
    .join("\n");

  const emptyIndexFallback =
    lang === "id"
      ? "- *(tidak ada domain SPEC aktif tambahan)*"
      : "- *(no additional domain SPEC files active)*";

  const replacements: Record<string, string> = {
    "{{PROJECT_NAME}}": projectName,
    "{{OUT_DIR}}": outDir,
    "{{SPEC_DIR}}": specDir,
    "{{LEVEL}}": options.level,
    "{{LANG}}": lang,
    "{{SPEC_INDEX_LINKS}}": specIndexLinks.length > 0 ? specIndexLinks : emptyIndexFallback,
  };

  mkdirSync(specDirPath, { recursive: true });

  const filesToWrite = resolveSpecTemplateFiles({
    level: options.level,
    domains: options.domains,
    cherryPicks: options.cherryPicks,
    catalog: options.catalog,
    discipline,
  });

  const created: string[] = [];
  const overwritten: string[] = [];
  const skipped: string[] = [];

  for (const item of filesToWrite) {
    const targetPath = resolve(specDirPath, item.targetName);
    const relTarget = relative(specDirPath, targetPath);
    if (relTarget.startsWith("..") || isAbsolute(relTarget)) {
      throw new Error(`Invalid SPEC target filename "${item.targetName}"`);
    }
    const existed = existsSync(targetPath);
    if (existed && !options.force) {
      skipped.push(targetPath);
      continue;
    }

    const templatePath = join(templatesLangDir, item.templateName);
    if (!existsSync(templatePath)) {
      throw new Error(`Missing SPEC template at ${templatePath}`);
    }

    const raw = readFileSync(templatePath, "utf8");
    const content = renderTemplate(raw, replacements);
    writeFileSync(targetPath, content, "utf8");

    if (existed) {
      overwritten.push(targetPath);
    } else {
      created.push(targetPath);
    }
  }

  const requiresAdr =
    options.level === "L4" ||
    options.catalog?.getDiscipline(discipline)?.config.levels[options.level].requires_adr_dir ===
      true;

  let adrDirPath: string | null = null;
  if (requiresAdr) {
    adrDirPath = resolveContainedDir(
      resolvedRoot,
      options.adrDir,
      "docs/adr",
      "adr_dir",
    ).absolutePath;
    mkdirSync(adrDirPath, { recursive: true });

    const adrReadmePath = join(adrDirPath, "README.md");
    const existed = existsSync(adrReadmePath);
    if (existed && !options.force) {
      skipped.push(adrReadmePath);
    } else {
      writeFileSync(adrReadmePath, renderAdrReadme(projectName, lang), "utf8");
      if (existed) {
        overwritten.push(adrReadmePath);
      } else {
        created.push(adrReadmePath);
      }
    }
  }

  return { specDirPath, adrDirPath, created, overwritten, skipped };
}
