import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import yaml from "js-yaml";
import type { CompiledGuide } from "./compiler.js";
import { getDomainLabel } from "./groups.js";
import { DEFAULT_LANG, type Lang } from "./i18n.js";
import {
  getPackagePaths,
  getWorkspacePaths,
  normalizeContainedRelativeDir,
  resolveContainedDir,
} from "./paths.js";
import {
  DOMAINS,
  FEATURE_SPEC_FILENAME,
  PROJECT_BRIEF_FILENAME,
  PROJECT_SPEC_FILENAME,
  PlaybookManifestSchema,
  ProfileConfigSchema,
  getGuideFilename,
  getSpecFilename,
  isSpecDomain,
  maxLevel,
  type DisciplineProfileEntry,
  type Domain,
  type Level,
  type PlaybookManifest,
  type ProfileConfig,
} from "./schema.js";
import { normalizeSpecDir } from "./spec-templates.js";

export interface WriteGuidesResult {
  outDirPath: string;
  written: string[];
  unchanged: string[];
}

export interface RenderAgentsOptions {
  projectName?: string;
  lang?: Lang;
  specDir?: string;
  outDir: string;
  disciplines: Readonly<Record<string, DisciplineProfileEntry>>;
  domains: readonly Domain[];
  domainEffectiveLevels?: Partial<Record<Domain, Level>>;
  catalogVersion: string;
  templatePath?: string;
}

export interface WriteAgentsOptions extends RenderAgentsOptions {
  force?: boolean;
}

export interface WriteAgentsResult {
  path: string;
  status: "created" | "overwritten" | "skipped";
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function formatZodIssues(issues: ReadonlyArray<{ path: Array<string | number>; message: string }>): string {
  return issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
}

export function normalizeOutDir(outDir: string): string {
  return normalizeContainedRelativeDir(outDir, "docs/guide", "out_dir");
}

export function writeGeneratedGuides(
  projectRoot: string,
  outDir: string,
  guides: readonly CompiledGuide[],
): WriteGuidesResult {
  const { absolutePath: outDirPath } = resolveContainedDir(
    projectRoot,
    outDir,
    "docs/guide",
    "out_dir",
  );
  mkdirSync(outDirPath, { recursive: true });

  const written: string[] = [];
  const unchanged: string[] = [];

  for (const guide of guides) {
    const filePath = join(outDirPath, guide.filename);
    const normalizedContent = guide.content.replace(/\r\n/g, "\n");
    if (existsSync(filePath)) {
      const existing = readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
      if (existing === normalizedContent) {
        unchanged.push(filePath);
        continue;
      }
    }
    writeFileSync(filePath, normalizedContent, "utf8");
    written.push(filePath);
  }

  return { outDirPath, written, unchanged };
}

export function writeProfile(
  projectRoot: string,
  profile: ProfileConfig,
  customPath?: string,
): string {
  const parsed = ProfileConfigSchema.parse({
    ...profile,
    out_dir: normalizeOutDir(profile.out_dir),
    spec_dir: normalizeSpecDir(profile.spec_dir),
  });

  const targetPath = customPath
    ? resolve(projectRoot, customPath)
    : getWorkspacePaths(projectRoot).profilePath;
  mkdirSync(dirname(targetPath), { recursive: true });

  const serialized = yaml
    .dump(parsed, {
      lineWidth: 100,
      noRefs: true,
      sortKeys: false,
    })
    .replace(/\r\n/g, "\n");

  const finalContent = serialized.endsWith("\n") ? serialized : `${serialized}\n`;
  writeFileSync(targetPath, finalContent, "utf8");
  return targetPath;
}

export function readProfile(projectRoot: string, customPath?: string): ProfileConfig | null {
  const targetPath = customPath
    ? resolve(projectRoot, customPath)
    : getWorkspacePaths(projectRoot).profilePath;
  if (!existsSync(targetPath)) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = yaml.load(readFileSync(targetPath, "utf8"));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid YAML in ${targetPath}: ${message}`);
  }

  const result = ProfileConfigSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`Invalid profile schema in ${targetPath}: ${formatZodIssues(result.error.issues)}`);
  }

  return result.data;
}

export function writeManifest(projectRoot: string, manifest: PlaybookManifest): string {
  const activeSet = new Set<Domain>(manifest.domains);
  const normalized: PlaybookManifest = PlaybookManifestSchema.parse({
    ...manifest,
    outDir: normalizeOutDir(manifest.outDir),
    specDir: normalizeSpecDir(manifest.specDir),
    domains: DOMAINS.filter((d) => activeSet.has(d)),
  });

  const { playbookDir, manifestPath } = getWorkspacePaths(projectRoot);
  mkdirSync(playbookDir, { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(normalized, null, 2)}\n`, "utf8");
  return manifestPath;
}

export function readManifest(projectRoot: string): PlaybookManifest | null {
  const { manifestPath } = getWorkspacePaths(projectRoot);
  if (!existsSync(manifestPath)) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid JSON in ${manifestPath}: ${message}`);
  }

  const result = PlaybookManifestSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `Invalid manifest schema in ${manifestPath}: ${formatZodIssues(result.error.issues)}`,
    );
  }

  return result.data;
}

function selectLanguageSection(template: string, lang: Lang): string {
  const langBlockRe = /<!--\s*lang:\s*(en|id)\s*-->([\s\S]*?)<!--\s*\/lang\s*-->/g;
  const blocks = new Map<string, string>();
  let match: RegExpExecArray | null;

  while ((match = langBlockRe.exec(template)) !== null) {
    blocks.set(match[1]!, match[2]!.trim());
  }

  if (blocks.size === 0) {
    return template;
  }

  const selected = blocks.get(lang) ?? blocks.get(DEFAULT_LANG);
  if (!selected) {
    throw new Error(`Template does not contain a section for language "${lang}"`);
  }
  return selected;
}

function getHighestLevel(disciplines: Readonly<Record<string, DisciplineProfileEntry>>): Level {
  let highest: Level = "L1";
  for (const entry of Object.values(disciplines)) {
    highest = maxLevel(highest, entry.level);
  }
  return highest;
}

function formatProfileLine(disciplines: Readonly<Record<string, DisciplineProfileEntry>>): string {
  return Object.entries(disciplines)
    .sort(([a], [b]) => compareText(a, b))
    .map(([discId, entry]) => {
      const parts = [`${discId} (${entry.level})`];
      if (entry.mode) {
        parts.push(`mode=${entry.mode}`);
      }
      if (entry.cherry_picks.length > 0) {
        parts.push(`cherry-picks=[${entry.cherry_picks.join(", ")}]`);
      }
      return parts.join(" ");
    })
    .join("; ");
}

function formatPrimarySpecLinks(level: Level, specDir: string, lang: Lang): string {
  if (level === "L1") {
    return lang === "id"
      ? `- **Brief Proyek:** [${PROJECT_BRIEF_FILENAME}](./${specDir}/${PROJECT_BRIEF_FILENAME})`
      : `- **Project Brief:** [${PROJECT_BRIEF_FILENAME}](./${specDir}/${PROJECT_BRIEF_FILENAME})`;
  }
  if (level === "L2") {
    return lang === "id"
      ? `- **Spec Proyek Terpadu:** [${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})`
      : `- **Unified Project Spec:** [${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})`;
  }

  const lines =
    lang === "id"
      ? [
          `- **Spec Induk Proyek:** [${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})`,
          `- **Spec Fitur & Alur:** [${FEATURE_SPEC_FILENAME}](./${specDir}/${FEATURE_SPEC_FILENAME})`,
        ]
      : [
          `- **Master Project Spec:** [${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})`,
          `- **Feature & Flow Spec:** [${FEATURE_SPEC_FILENAME}](./${specDir}/${FEATURE_SPEC_FILENAME})`,
        ];

  if (level === "L4") {
    lines.push(
      lang === "id"
        ? "- **Architecture Decision Records:** [`docs/adr/`](./docs/adr/)"
        : "- **Architecture Decision Records:** [`docs/adr/`](./docs/adr/)",
    );
  }
  return lines.join("\n");
}

function formatSpecCell(
  domain: Domain,
  effectiveLevel: Level,
  specDir: string,
  lang: Lang,
): string {
  if (!isSpecDomain(domain)) {
    return lang === "id"
      ? "*(tanpa SPEC: panduan eksekusi murni)*"
      : "*(no SPEC: pure execution guide)*";
  }
  if (effectiveLevel === "L1") {
    return `[${PROJECT_BRIEF_FILENAME}](./${specDir}/${PROJECT_BRIEF_FILENAME})`;
  }
  if (effectiveLevel === "L2") {
    return `[${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})`;
  }
  const specFile = getSpecFilename(domain);
  return `[${specFile}](./${specDir}/${specFile})`;
}

export function renderAgentsMd(options: RenderAgentsOptions): string {
  const lang = options.lang ?? DEFAULT_LANG;
  const templatePath =
    options.templatePath ?? join(getPackagePaths().templatesDir, "AGENTS.md.tmpl");
  const rawTemplate = readFileSync(templatePath, "utf8").replace(/\r\n/g, "\n");
  const template = selectLanguageSection(rawTemplate, lang);

  const normalizedOut = normalizeOutDir(options.outDir);
  const normalizedSpec = normalizeSpecDir(options.specDir);
  const activeSet = new Set<Domain>(options.domains);
  const orderedDomains = DOMAINS.filter((d) => activeSet.has(d));
  const highestLevel = getHighestLevel(options.disciplines);

  const pairedTableRows = orderedDomains
    .map((domain) => {
      const { label } = getDomainLabel(domain, lang);
      const guideFile = getGuideFilename(domain);
      const guideCell = `[${guideFile}](./${normalizedOut}/${guideFile})`;
      const effectiveLevel = options.domainEffectiveLevels?.[domain] ?? highestLevel;
      const specCell = formatSpecCell(domain, effectiveLevel, normalizedSpec, lang);
      return `| **${label}** | ${specCell} | ${guideCell} |`;
    })
    .join("\n");

  const replacements: Record<string, string> = {
    "{{PROJECT_NAME}}": options.projectName ?? "specforge-project",
    "{{SPEC_DIR}}": normalizedSpec,
    "{{OUT_DIR}}": normalizedOut,
    "{{PROFILE_SUMMARY}}": formatProfileLine(options.disciplines),
    "{{PRIMARY_SPEC_LINKS}}": formatPrimarySpecLinks(highestLevel, normalizedSpec, lang),
    "{{PAIRED_TABLE_ROWS}}": pairedTableRows,
    "{{CATALOG_VERSION}}": options.catalogVersion,
  };

  let rendered = template;
  for (const [token, value] of Object.entries(replacements)) {
    rendered = rendered.split(token).join(value);
  }
  return rendered.endsWith("\n") ? rendered : `${rendered}\n`;
}

export function writeAgentsMd(
  projectRoot: string,
  options: WriteAgentsOptions,
): WriteAgentsResult {
  const resolvedRoot = resolve(projectRoot);
  const { agentsMdPath } = getWorkspacePaths(resolvedRoot);
  const existed = existsSync(agentsMdPath);

  if (existed && !options.force) {
    return { path: agentsMdPath, status: "skipped" };
  }

  const content = renderAgentsMd({
    ...options,
    projectName: options.projectName ?? basename(resolvedRoot),
  });
  writeFileSync(agentsMdPath, content, "utf8");

  return {
    path: agentsMdPath,
    status: existed ? "overwritten" : "created",
  };
}
