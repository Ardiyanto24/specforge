import { getDomainLabel } from "./groups.js";
import { DEFAULT_LANG, getMessages, type Lang } from "./i18n.js";
import { filterFragmentByLevel, type ParsedModule, type TargetFragment } from "./parser.js";
import type { ResolveResult } from "./resolver.js";
import {
  DOMAINS,
  PROJECT_BRIEF_FILENAME,
  PROJECT_SPEC_FILENAME,
  getGuideFilename,
  getSpecFilename,
  isSpecDomain,
  maxLevel,
  type Domain,
  type Level,
} from "./schema.js";

export interface CompileInput {
  resolved: ResolveResult;
  catalogVersion: string;
  presetId?: string | null;
  specDir?: string;
  lang?: Lang;
}

export interface CompiledGuide {
  domain: Domain;
  filename: string;
  effectiveLevel: Level;
  moduleIds: string[];
  content: string;
}

interface FenceState {
  char: "`" | "~";
  length: number;
}

interface TargetedEntry {
  module: ParsedModule;
  fragment: TargetFragment;
}

const FENCE_RE = /^(`{3,}|~{3,})(.*)$/;
const H2_RE = /^##\s+(?:\d+[.)]\s+)?(.+)$/;

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function updateFenceState(line: string, activeFence: FenceState | null): FenceState | null {
  const trimmed = line.trimStart();
  const match = FENCE_RE.exec(trimmed);
  if (!match) {
    return activeFence;
  }

  const marker = match[1]!;
  const rest = match[2] ?? "";
  const char = marker[0] as "`" | "~";

  if (activeFence === null) {
    if (char === "`" && rest.includes("`")) {
      return null;
    }
    return { char, length: marker.length };
  }

  if (char === activeFence.char && marker.length >= activeFence.length && rest.trim() === "") {
    return null;
  }
  return activeFence;
}

function numberLevel2Headings(
  body: string,
  startNumber: number,
): { text: string; nextNumber: number } {
  let current = startNumber;
  let activeFence: FenceState | null = null;

  const lines = body.split("\n").map((line) => {
    const wasInFence = activeFence !== null;
    activeFence = updateFenceState(line, activeFence);
    if (wasInFence || activeFence !== null) {
      return line;
    }
    const match = H2_RE.exec(line);
    if (!match) {
      return line;
    }
    const heading = `## ${current}. ${match[1]!.trim()}`;
    current += 1;
    return heading;
  });

  return { text: lines.join("\n").trim(), nextNumber: current };
}

function normalizeSpecDir(specDir?: string): string {
  const raw = (specDir ?? "docs/spec").replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
  return raw.length > 0 ? raw : "docs/spec";
}

// Tier 0 = domain _core, Tier 1 = stacked discipline/<name> deltas, Tier 2 = options & bridges.
function getStackTier(mod: ParsedModule, domain: Domain): number {
  if (
    mod.frontmatter.id === `${domain}/_core` ||
    (mod.frontmatter.domain === domain && mod.frontmatter.group === "core")
  ) {
    return 0;
  }
  if (
    mod.frontmatter.domain === domain &&
    (mod.frontmatter.discipline_delta !== undefined || mod.frontmatter.group === "discipline")
  ) {
    return 1;
  }
  return 2;
}

function compareTargetedEntries(a: TargetedEntry, b: TargetedEntry, domain: Domain): number {
  const tierDiff = getStackTier(a.module, domain) - getStackTier(b.module, domain);
  if (tierDiff !== 0) {
    return tierDiff;
  }

  if (getStackTier(a.module, domain) === 1) {
    const aDisc = a.module.frontmatter.discipline_delta ?? a.module.frontmatter.id;
    const bDisc = b.module.frontmatter.discipline_delta ?? b.module.frontmatter.id;
    const discCmp = compareText(aDisc, bDisc);
    if (discCmp !== 0) {
      return discCmp;
    }
  }

  const orderCmp = a.module.frontmatter.order - b.module.frontmatter.order;
  if (orderCmp !== 0) {
    return orderCmp;
  }
  return compareText(a.module.frontmatter.id, b.module.frontmatter.id);
}

function formatProfileSummary(resolved: ResolveResult): {
  profileInline: string;
  levelsInline: string;
  cherryPicksInline: string;
} {
  const entries = Object.entries(resolved.disciplines).sort(([a], [b]) => compareText(a, b));
  const profileParts: string[] = [];
  const levelParts: string[] = [];
  const allCherryPicks: string[] = [];

  for (const [discId, entry] of entries) {
    const modePart = entry.mode ? `/${entry.mode}` : "";
    profileParts.push(`${discId}:${entry.level}${modePart}`);
    levelParts.push(`${discId}=${entry.level}`);
    for (const cp of entry.cherry_picks) {
      allCherryPicks.push(`${discId}:${cp}`);
    }
  }

  return {
    profileInline: profileParts.join(", "),
    levelsInline: levelParts.join(", "),
    cherryPicksInline: allCherryPicks.length > 0 ? allCherryPicks.join(", ") : "none",
  };
}

function formatPairedSpecRef(
  domain: Domain,
  effectiveLevel: Level,
  specDir: string,
  lang: Lang,
): string | null {
  if (!isSpecDomain(domain)) {
    return null;
  }
  if (effectiveLevel === "L1") {
    return `\`${specDir}/${PROJECT_BRIEF_FILENAME}\``;
  }
  if (effectiveLevel === "L2") {
    return `\`${specDir}/${PROJECT_SPEC_FILENAME}\``;
  }
  const specFile = getSpecFilename(domain);
  return lang === "id"
    ? `\`${specDir}/${specFile}\` (induk: \`${specDir}/${PROJECT_SPEC_FILENAME}\`)`
    : `\`${specDir}/${specFile}\` (parent: \`${specDir}/${PROJECT_SPEC_FILENAME}\`)`;
}

function getFallbackLevel(resolved: ResolveResult): Level {
  let highest: Level = "L1";
  for (const entry of Object.values(resolved.disciplines)) {
    highest = maxLevel(highest, entry.level);
  }
  return highest;
}

export function compileGuides(input: CompileInput): CompiledGuide[] {
  const { resolved, catalogVersion, presetId } = input;
  if (!resolved.ok) {
    const summary = resolved.errors.map((e) => e.message).join("; ");
    throw new Error(`Cannot compile guides with resolution errors: ${summary}`);
  }

  const lang = input.lang ?? DEFAULT_LANG;
  const messages = getMessages(lang);
  const activeSet = new Set<Domain>(resolved.activeDomains);
  const orderedActiveDomains = DOMAINS.filter((d) => activeSet.has(d));
  const presetLabel = presetId ?? "custom";
  const specDir = normalizeSpecDir(input.specDir);
  const { profileInline, levelsInline, cherryPicksInline } = formatProfileSummary(resolved);
  const fallbackLevel = getFallbackLevel(resolved);

  return orderedActiveDomains.map((domain) => {
    const entries: TargetedEntry[] = [];

    for (const mod of resolved.resolved) {
      for (const fragment of mod.fragments) {
        if (fragment.target === domain) {
          entries.push({ module: mod, fragment });
        }
      }
    }

    entries.sort((a, b) => compareTargetedEntries(a, b, domain));

    const domainLevel = resolved.domainEffectiveLevels[domain] ?? fallbackLevel;
    const moduleIds = entries.map((e) => e.module.frontmatter.id);
    const filename = getGuideFilename(domain);
    const domainMeta = getDomainLabel(domain, lang);
    const pairedSpec = formatPairedSpecRef(domain, domainLevel, specDir, lang);

    const headerLines: string[] = [
      `<!-- AUTO-GENERATED by specforge v${catalogVersion} | DO NOT EDIT MANUALLY -->`,
      `<!-- Profile: ${profileInline} | Cherry-Picks: ${cherryPicksInline} | Preset: ${presetLabel} | Lang: ${lang} -->`,
      `<!-- Modules: ${moduleIds.join(", ")} -->`,
      "",
      `# ${messages.guide.compiledBanner(domainMeta.label)}`,
      "",
      `> ${messages.guide.generatedBy(catalogVersion)} (${messages.guide.presetLabel}: \`${presetLabel}\`). ${messages.guide.aiExecutionNote}`,
      `> ${messages.guide.profileLabel}: \`${profileInline}\` | ${messages.guide.levelLabel}: \`${levelsInline}\` | ${messages.guide.cherryPicksLabel}: \`${cherryPicksInline}\``,
      `> ${messages.guide.activeModulesLabel}: ${moduleIds.map((id) => `\`${id}\``).join(", ")}`,
    ];

    if (pairedSpec !== null) {
      headerLines.push(`> ${messages.guide.pairedSpecLabel}: ${pairedSpec}`);
    }

    const relatedDomains = orderedActiveDomains.filter((other) => other !== domain);
    if (relatedDomains.length > 0) {
      const links = relatedDomains
        .map((other) => {
          const otherFile = getGuideFilename(other);
          return `[${otherFile}](./${otherFile})`;
        })
        .join(" | ");
      const relatedPrefix = lang === "id" ? "Panduan terkait" : "Related guides";
      headerLines.push(`> ${relatedPrefix}: ${links}`);
    }

    const sections: string[] = [];
    const checklistItems: string[] = [];
    const seenChecklist = new Set<string>();
    let sectionNumber = 1;

    for (const entry of entries) {
      const modLevel = resolved.effectiveLevels[entry.module.frontmatter.id] ?? domainLevel;
      const filtered = filterFragmentByLevel(entry.fragment, modLevel, entry.module.filePath);

      if (filtered.body.length > 0) {
        const numbered = numberLevel2Headings(filtered.body, sectionNumber);
        sectionNumber = numbered.nextNumber;
        sections.push(numbered.text);
      }

      for (const item of filtered.checklist) {
        if (!seenChecklist.has(item)) {
          seenChecklist.add(item);
          checklistItems.push(item);
        }
      }
    }

    if (checklistItems.length > 0) {
      const checklistBlock = [
        `## ${sectionNumber}. ${messages.guide.checklistHeading}`,
        "",
        ...checklistItems.map((item) => `- [ ] ${item}`),
      ].join("\n");
      sections.push(checklistBlock);
    }

    const content = [headerLines.join("\n"), "---", ...sections].join("\n\n").replace(/\r\n/g, "\n") + "\n";

    return {
      domain,
      filename,
      effectiveLevel: domainLevel,
      moduleIds,
      content,
    };
  });
}
