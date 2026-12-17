import { readFileSync } from "node:fs";
import matter from "gray-matter";
import yaml from "js-yaml";
import {
  DomainSchema,
  LevelSchema,
  ModuleFrontmatterSchema,
  compareLevels,
  isLevelInRange,
  type Domain,
  type Level,
  type ModuleFrontmatter,
} from "./schema.js";

export interface LevelRange {
  min: Level;
  max: Level;
}

export interface ChecklistItem {
  text: string;
  levelRange: LevelRange | null;
}

export interface TargetFragment {
  target: Domain;
  body: string;
  checklist: ChecklistItem[];
}

export interface FilteredFragment {
  target: Domain;
  body: string;
  checklist: string[];
}

export interface ParsedModule {
  filePath: string;
  frontmatter: ModuleFrontmatter;
  fragments: TargetFragment[];
}

interface FenceState {
  char: "`" | "~";
  length: number;
}

const TARGET_DIRECTIVE_RE = /^<!--\s*target:\s*([^\s>]+)\s*-->$/;
const CHECKLIST_DIRECTIVE_RE = /^<!--\s*checklist\s*-->$/;
const CHECKLIST_ITEM_RE = /^[-*]\s+(?:\[[ xX]\]\s+)?(.+)$/;
const LEVEL_OPEN_CANDIDATE_RE = /^<!--\s*level\b(.*)-->$/i;
const LEVEL_CLOSE_CANDIDATE_RE = /^<!--\s*\/level\b(.*)-->$/i;
const LEVEL_OPEN_VALID_RE = /^<!--\s*level:\s*(L[1-4])(\+|\.\.(L[1-4]))?\s*-->$/;
const LEVEL_CLOSE_VALID_RE = /^<!--\s*\/level\s*-->$/;
const FENCE_OPEN_RE = /^(`{3,}|~{3,})(.*)$/;

function updateFenceState(line: string, activeFence: FenceState | null): FenceState | null {
  const trimmed = line.trimStart();
  const match = FENCE_OPEN_RE.exec(trimmed);
  if (!match) {
    return activeFence;
  }

  const marker = match[1]!;
  const rest = match[2] ?? "";
  const char = marker[0] as "`" | "~";

  if (activeFence === null) {
    // CommonMark forbids backticks in backtick fence info strings (prevents inline code false positives).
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

export function parseLevelDirective(
  line: string,
  filePath: string,
  lineNumber: number,
): { kind: "open"; range: LevelRange } | { kind: "close" } | null {
  const trimmed = line.trim();

  if (LEVEL_CLOSE_CANDIDATE_RE.test(trimmed)) {
    if (!LEVEL_CLOSE_VALID_RE.test(trimmed)) {
      throw new Error(
        `Invalid closing level directive at ${filePath}:${lineNumber}: "${trimmed}". Expected "<!-- /level -->".`,
      );
    }
    return { kind: "close" };
  }

  if (LEVEL_OPEN_CANDIDATE_RE.test(trimmed)) {
    const match = LEVEL_OPEN_VALID_RE.exec(trimmed);
    if (!match) {
      throw new Error(
        `Invalid level directive at ${filePath}:${lineNumber}: "${trimmed}". Expected L1-L4, L1+-L4+, or L1..L4 range.`,
      );
    }
    const start = LevelSchema.parse(match[1]);
    const suffix = match[2];
    const rangeEnd = match[3] ? LevelSchema.parse(match[3]) : undefined;

    if (suffix === "+") {
      return { kind: "open", range: { min: start, max: "L4" } };
    }
    if (rangeEnd !== undefined) {
      if (compareLevels(start, rangeEnd) > 0) {
        throw new Error(
          `Invalid level range at ${filePath}:${lineNumber}: "${trimmed}" (${start} must be <= ${rangeEnd}).`,
        );
      }
      return { kind: "open", range: { min: start, max: rangeEnd } };
    }
    return { kind: "open", range: { min: start, max: start } };
  }

  return null;
}

function splitBodyAndChecklist(
  content: string,
  startLine: number,
  filePath: string,
  target: Domain,
): TargetFragment {
  const lines = content.split("\n");
  const bodyLines: string[] = [];
  const checklist: ChecklistItem[] = [];

  let activeFence: FenceState | null = null;
  let inChecklist = false;
  let activeLevel: { range: LevelRange; lineNumber: number } | null = null;
  let hasBodyContent = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    const lineNumber = startLine + i;
    const trimmed = line.trim();

    if (!inChecklist) {
      const wasInFence = activeFence !== null;
      activeFence = updateFenceState(line, activeFence);

      if (!wasInFence && activeFence === null) {
        if (CHECKLIST_DIRECTIVE_RE.test(trimmed)) {
          if (activeLevel !== null) {
            throw new Error(
              `Unclosed <!-- level: ... --> directive opened at ${filePath}:${activeLevel.lineNumber} before <!-- checklist --> at line ${lineNumber}.`,
            );
          }
          inChecklist = true;
          continue;
        }

        const levelDir = parseLevelDirective(trimmed, filePath, lineNumber);
        if (levelDir) {
          if (levelDir.kind === "open") {
            if (activeLevel !== null) {
              throw new Error(
                `Nested <!-- level: ... --> directive at ${filePath}:${lineNumber} (previous block opened at line ${activeLevel.lineNumber}).`,
              );
            }
            activeLevel = { range: levelDir.range, lineNumber };
          } else {
            if (activeLevel === null) {
              throw new Error(
                `Unexpected <!-- /level --> directive with no matching opening block at ${filePath}:${lineNumber}.`,
              );
            }
            activeLevel = null;
          }
          bodyLines.push(line);
          continue;
        }
      }

      if (trimmed.length > 0) {
        hasBodyContent = true;
      }
      bodyLines.push(line);
      continue;
    }

    if (trimmed === "") {
      continue;
    }

    const levelDir = parseLevelDirective(trimmed, filePath, lineNumber);
    if (levelDir) {
      if (levelDir.kind === "open") {
        if (activeLevel !== null) {
          throw new Error(
            `Nested <!-- level: ... --> directive in checklist at ${filePath}:${lineNumber} (previous block opened at line ${activeLevel.lineNumber}).`,
          );
        }
        activeLevel = { range: levelDir.range, lineNumber };
      } else {
        if (activeLevel === null) {
          throw new Error(
            `Unexpected <!-- /level --> directive in checklist at ${filePath}:${lineNumber}.`,
          );
        }
        activeLevel = null;
      }
      continue;
    }

    const itemMatch = CHECKLIST_ITEM_RE.exec(trimmed);
    if (!itemMatch) {
      throw new Error(
        `Invalid checklist line at ${filePath}:${lineNumber} (target: ${target}): "${trimmed}"`,
      );
    }
    checklist.push({
      text: itemMatch[1]!.trim(),
      levelRange: activeLevel ? { ...activeLevel.range } : null,
    });
  }

  if (activeLevel !== null) {
    throw new Error(
      `Unclosed <!-- level: ... --> directive opened at ${filePath}:${activeLevel.lineNumber}.`,
    );
  }

  const body = bodyLines.join("\n").trim();
  if (!hasBodyContent || body.length === 0) {
    throw new Error(`Empty content block in ${filePath} (target: ${target})`);
  }

  return { target, body, checklist };
}

function splitTargetSections(
  content: string,
  startLine: number,
  filePath: string,
): Array<{ target: Domain; raw: string; startLine: number }> {
  const lines = content.split("\n");
  const sections: Array<{ target: Domain; lines: string[]; startLine: number }> = [];
  const seenTargets = new Set<Domain>();
  const preambleLines: string[] = [];

  let activeFence: FenceState | null = null;
  let current: { target: Domain; lines: string[]; startLine: number } | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    const lineNumber = startLine + i;
    const wasInFence = activeFence !== null;
    activeFence = updateFenceState(line, activeFence);

    const targetMatch =
      !wasInFence && activeFence === null ? TARGET_DIRECTIVE_RE.exec(line.trim()) : null;

    if (targetMatch) {
      const rawTarget = targetMatch[1]!;
      const parsedTarget = DomainSchema.safeParse(rawTarget);
      if (!parsedTarget.success) {
        throw new Error(`Unknown target domain "${rawTarget}" at ${filePath}:${lineNumber}`);
      }
      const target = parsedTarget.data;
      if (seenTargets.has(target)) {
        throw new Error(`Duplicate target block "${target}" at ${filePath}:${lineNumber}`);
      }
      seenTargets.add(target);
      current = { target, lines: [], startLine: lineNumber + 1 };
      sections.push(current);
      continue;
    }

    if (current) {
      current.lines.push(line);
    } else {
      preambleLines.push(line);
    }
  }

  if (sections.length > 0 && preambleLines.join("\n").trim().length > 0) {
    throw new Error(
      `Unexpected content before first <!-- target: ... --> block in ${filePath}`,
    );
  }

  return sections.map((section) => ({
    target: section.target,
    raw: section.lines.join("\n"),
    startLine: section.startLine,
  }));
}

function collapseBlankLinesOutsideFences(content: string): string {
  const lines = content.split("\n");
  const output: string[] = [];
  let activeFence: FenceState | null = null;
  let consecutiveBlank = 0;

  for (const line of lines) {
    activeFence = updateFenceState(line, activeFence);
    if (activeFence !== null) {
      consecutiveBlank = 0;
      output.push(line);
      continue;
    }

    if (line.trim() === "") {
      consecutiveBlank += 1;
      if (consecutiveBlank <= 1) {
        output.push("");
      }
    } else {
      consecutiveBlank = 0;
      output.push(line);
    }
  }

  return output.join("\n").trim();
}

export function filterContentByLevel(
  content: string,
  level: Level,
  filePath: string = "<inline>",
): string {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const kept: string[] = [];

  let activeFence: FenceState | null = null;
  let activeLevel: { range: LevelRange; lineNumber: number } | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    const lineNumber = i + 1;
    const wasInFence = activeFence !== null;
    activeFence = updateFenceState(line, activeFence);

    if (!wasInFence && activeFence === null) {
      const levelDir = parseLevelDirective(line.trim(), filePath, lineNumber);
      if (levelDir) {
        if (levelDir.kind === "open") {
          if (activeLevel !== null) {
            throw new Error(
              `Nested <!-- level: ... --> directive at ${filePath}:${lineNumber} (previous block opened at line ${activeLevel.lineNumber}).`,
            );
          }
          activeLevel = { range: levelDir.range, lineNumber };
        } else {
          if (activeLevel === null) {
            throw new Error(
              `Unexpected <!-- /level --> directive with no matching opening block at ${filePath}:${lineNumber}.`,
            );
          }
          activeLevel = null;
        }
        continue;
      }
    }

    if (activeLevel === null || isLevelInRange(level, activeLevel.range.min, activeLevel.range.max)) {
      kept.push(line);
    }
  }

  if (activeLevel !== null) {
    throw new Error(
      `Unclosed <!-- level: ... --> directive opened at ${filePath}:${activeLevel.lineNumber}.`,
    );
  }

  return collapseBlankLinesOutsideFences(kept.join("\n"));
}

export function filterFragmentByLevel(
  fragment: TargetFragment,
  level: Level,
  filePath: string = "<fragment>",
): FilteredFragment {
  const body = filterContentByLevel(fragment.body, level, filePath);
  const checklist = fragment.checklist
    .filter(
      (item) =>
        item.levelRange === null || isLevelInRange(level, item.levelRange.min, item.levelRange.max),
    )
    .map((item) => item.text);

  return {
    target: fragment.target,
    body,
    checklist,
  };
}

// Restrict frontmatter parsing to js-yaml v4 and disable gray-matter's eval-based JS/Coffee engines.
const SAFE_MATTER_OPTIONS = {
  engines: {
    yaml: (input: string): Record<string, unknown> => {
      const loaded = yaml.load(input);
      if (loaded === null || loaded === undefined) {
        return {};
      }
      if (typeof loaded !== "object" || Array.isArray(loaded)) {
        throw new Error("Frontmatter must be a YAML mapping");
      }
      return loaded as Record<string, unknown>;
    },
    javascript: (): never => {
      throw new Error("JavaScript frontmatter engine is disabled for security");
    },
    js: (): never => {
      throw new Error("JavaScript frontmatter engine is disabled for security");
    },
    coffee: (): never => {
      throw new Error("CoffeeScript frontmatter engine is disabled for security");
    },
  },
};

export function parseModuleContent(rawContent: string, filePath: string): ParsedModule {
  const normalized = rawContent.replace(/\r\n/g, "\n");
  let parsedMatter: matter.GrayMatterFile<string>;

  try {
    parsedMatter = matter(normalized, SAFE_MATTER_OPTIONS);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse YAML frontmatter in ${filePath}: ${message}`);
  }

  const frontmatterResult = ModuleFrontmatterSchema.safeParse(parsedMatter.data);
  if (!frontmatterResult.success) {
    const details = frontmatterResult.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid frontmatter in ${filePath}: ${details}`);
  }

  const frontmatter = frontmatterResult.data;
  const prefixLength = normalized.length - parsedMatter.content.length;
  const contentStartLine =
    prefixLength > 0 ? normalized.slice(0, prefixLength).split("\n").length : 1;

  const targetSections = splitTargetSections(parsedMatter.content, contentStartLine, filePath);

  if (targetSections.length === 0) {
    if (frontmatter.domain === "bridge") {
      throw new Error(
        `Bridge module ${filePath} must declare at least one <!-- target: ... --> block`,
      );
    }
    return {
      filePath,
      frontmatter,
      fragments: [
        splitBodyAndChecklist(parsedMatter.content, contentStartLine, filePath, frontmatter.domain),
      ],
    };
  }

  return {
    filePath,
    frontmatter,
    fragments: targetSections.map((section) =>
      splitBodyAndChecklist(section.raw, section.startLine, filePath, section.target),
    ),
  };
}

export function parseModuleFile(filePath: string): ParsedModule {
  return parseModuleContent(readFileSync(filePath, "utf8"), filePath);
}
