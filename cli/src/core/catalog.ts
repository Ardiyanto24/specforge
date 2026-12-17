import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import yaml from "js-yaml";
import { parseModuleFile, type ParsedModule } from "./parser.js";
import {
  CapabilitiesConfigSchema,
  DisciplineConfigSchema,
  PresetConfigSchema,
  isLevelInRange,
  maxLevel,
  type CapabilitiesConfig,
  type CapabilityBundle,
  type DisciplineConfig,
  type Domain,
  type Level,
  type ModuleDomain,
  type PresetConfig,
} from "./schema.js";

export interface LoadedPreset {
  filePath: string;
  config: PresetConfig;
}

export interface LoadedDiscipline {
  dir: string;
  filePath: string;
  config: DisciplineConfig;
  capabilitiesFilePath: string | null;
  capabilities: CapabilitiesConfig | null;
  presets: readonly LoadedPreset[];
  specTemplatesDir: string;
}

export interface DisciplineSelection {
  level: Level;
  mode?: string;
  exposure?: string;
  cherry_picks?: readonly string[];
}

export type DisciplinesSelectionMap = Readonly<Record<string, DisciplineSelection>>;

export interface VisibleModulesQuery {
  disciplines: DisciplinesSelectionMap;
  domain?: ModuleDomain;
  includeInternal?: boolean;
}

export interface Catalog {
  readonly rootDir: string;
  readonly version: string;
  readonly disciplines: readonly LoadedDiscipline[];
  readonly modules: readonly ParsedModule[];
  readonly presets: readonly LoadedPreset[];
  getDiscipline(id: string): LoadedDiscipline | undefined;
  getCapabilities(disciplineId: string): CapabilitiesConfig | undefined;
  getCapabilityBundle(disciplineId: string, capabilityId: string): CapabilityBundle | undefined;
  getCapabilitiesForLevel(disciplineId: string, baseLevel: Level): CapabilityBundle[];
  getModule(id: string): ParsedModule | undefined;
  getModulesByDomain(domain: ModuleDomain): ParsedModule[];
  getGroupsForDomain(domain: ModuleDomain): string[];
  getPreset(id: string): LoadedPreset | undefined;
  getPresetsByDiscipline(disciplineId: string): LoadedPreset[];
  getDisciplineDeltaModule(domain: Domain, disciplineId: string): ParsedModule | undefined;
  getModulesForProfile(disciplines: DisciplinesSelectionMap): ParsedModule[];
  getVisibleModules(query: VisibleModulesQuery): ParsedModule[];
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function collectFiles(dir: string, predicate: (filename: string) => boolean): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    compareText(a.name, b.name),
  );
  const results: string[] = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, predicate));
    } else if (entry.isFile() && predicate(entry.name)) {
      results.push(fullPath);
    }
  }

  return results;
}

function readCatalogVersion(rootDir: string): string {
  const pkgPath = join(rootDir, "package.json");
  if (!existsSync(pkgPath)) {
    return "0.0.0";
  }
  try {
    const parsed = JSON.parse(readFileSync(pkgPath, "utf8")) as { version?: unknown };
    return typeof parsed.version === "string" && parsed.version.length > 0
      ? parsed.version
      : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

function loadYamlFile(filePath: string, label: string): unknown {
  try {
    return yaml.load(readFileSync(filePath, "utf8"));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse YAML ${label} ${filePath}: ${message}`);
  }
}

function formatZodIssues(issues: ReadonlyArray<{ path: Array<string | number>; message: string }>): string {
  return issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
}

function parseDisciplineFile(filePath: string, expectedDirName: string): DisciplineConfig {
  const raw = loadYamlFile(filePath, "discipline config");
  const result = DisciplineConfigSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid discipline config in ${filePath}: ${formatZodIssues(result.error.issues)}`);
  }
  if (result.data.id !== expectedDirName) {
    throw new Error(
      `Discipline ID "${result.data.id}" in ${filePath} does not match directory name "${expectedDirName}"`,
    );
  }
  return result.data;
}

function parseCapabilitiesFile(filePath: string, expectedDiscipline: string): CapabilitiesConfig {
  const raw = loadYamlFile(filePath, "capabilities config");
  const result = CapabilitiesConfigSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid capabilities config in ${filePath}: ${formatZodIssues(result.error.issues)}`);
  }
  if (result.data.discipline !== expectedDiscipline) {
    throw new Error(
      `Capabilities discipline "${result.data.discipline}" in ${filePath} does not match "${expectedDiscipline}"`,
    );
  }
  return result.data;
}

function parsePresetFile(filePath: string, expectedDiscipline: string): LoadedPreset {
  const raw = loadYamlFile(filePath, "preset");
  const result = PresetConfigSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid preset in ${filePath}: ${formatZodIssues(result.error.issues)}`);
  }
  if (result.data.discipline !== expectedDiscipline) {
    throw new Error(
      `Preset "${result.data.id}" in ${filePath} declares discipline "${result.data.discipline}" inside "${expectedDiscipline}"`,
    );
  }
  return { filePath, config: result.data };
}

function findYamlPath(dir: string, baseName: string): string | null {
  const yamlPath = join(dir, `${baseName}.yaml`);
  if (existsSync(yamlPath)) {
    return yamlPath;
  }
  const ymlPath = join(dir, `${baseName}.yml`);
  if (existsSync(ymlPath)) {
    return ymlPath;
  }
  return null;
}

export function isModuleApplicableToDisciplines(
  mod: ParsedModule,
  activeDisciplineIds: ReadonlySet<string>,
): boolean {
  if (mod.frontmatter.disciplines.includes("shared")) {
    return true;
  }
  return mod.frontmatter.disciplines.some((id) => activeDisciplineIds.has(id));
}

export function isInternalModule(mod: ParsedModule): boolean {
  return (
    mod.frontmatter.group === "core" ||
    mod.frontmatter.group === "discipline" ||
    mod.frontmatter.discipline_delta !== undefined ||
    mod.frontmatter.id.endsWith("/_core")
  );
}

export function computeBaseLevelForModule(
  mod: ParsedModule,
  disciplines: DisciplinesSelectionMap,
): Level | null {
  const entries = Object.entries(disciplines);
  if (entries.length === 0) {
    return null;
  }

  const isShared = mod.frontmatter.disciplines.includes("shared");
  let highest: Level | null = null;

  for (const [discId, entry] of entries) {
    if (!isShared && !mod.frontmatter.disciplines.includes(discId)) {
      continue;
    }
    highest = highest === null ? entry.level : maxLevel(highest, entry.level);
  }

  return highest;
}

export function loadCatalog(rootDir: string): Catalog {
  const resolvedRoot = resolve(rootDir);
  if (!existsSync(resolvedRoot)) {
    throw new Error(`Catalog root does not exist: ${resolvedRoot}`);
  }

  const disciplinesRoot = join(resolvedRoot, "disciplines");
  const disciplineMap = new Map<string, LoadedDiscipline>();
  const presetMap = new Map<string, LoadedPreset>();

  if (existsSync(disciplinesRoot)) {
    const discEntries = readdirSync(disciplinesRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .sort((a, b) => compareText(a.name, b.name));

    for (const entry of discEntries) {
      const discDir = join(disciplinesRoot, entry.name);
      const discFilePath = findYamlPath(discDir, "discipline");
      if (!discFilePath) {
        continue;
      }

      const config = parseDisciplineFile(discFilePath, entry.name);
      const existingDisc = disciplineMap.get(config.id);
      if (existingDisc) {
        throw new Error(
          `Duplicate discipline ID "${config.id}" found in:\n  - ${existingDisc.filePath}\n  - ${discFilePath}`,
        );
      }

      const capFilePath = findYamlPath(discDir, "capabilities");
      const capabilities = capFilePath ? parseCapabilitiesFile(capFilePath, config.id) : null;

      const presetFiles = collectFiles(
        join(discDir, "presets"),
        (name) => name.endsWith(".yaml") || name.endsWith(".yml"),
      );
      const discPresets: LoadedPreset[] = [];

      for (const presetPath of presetFiles) {
        const preset = parsePresetFile(presetPath, config.id);
        const existingPreset = presetMap.get(preset.config.id);
        if (existingPreset) {
          throw new Error(
            `Duplicate preset ID "${preset.config.id}" found in:\n  - ${existingPreset.filePath}\n  - ${preset.filePath}`,
          );
        }
        presetMap.set(preset.config.id, preset);
        discPresets.push(preset);
      }

      discPresets.sort((a, b) => compareText(a.config.id, b.config.id));

      disciplineMap.set(config.id, {
        dir: discDir,
        filePath: discFilePath,
        config,
        capabilitiesFilePath: capFilePath,
        capabilities,
        presets: discPresets,
        specTemplatesDir: join(discDir, "templates", "spec"),
      });
    }
  }

  const moduleFiles = collectFiles(join(resolvedRoot, "modules"), (name) => name.endsWith(".md"));
  const moduleMap = new Map<string, ParsedModule>();

  for (const filePath of moduleFiles) {
    const mod = parseModuleFile(filePath);
    const existing = moduleMap.get(mod.frontmatter.id);
    if (existing) {
      throw new Error(
        `Duplicate module ID "${mod.frontmatter.id}" found in:\n  - ${existing.filePath}\n  - ${mod.filePath}`,
      );
    }
    moduleMap.set(mod.frontmatter.id, mod);
  }

  const disciplines = Array.from(disciplineMap.values()).sort((a, b) =>
    compareText(a.config.id, b.config.id),
  );

  const modules = Array.from(moduleMap.values()).sort((a, b) => {
    const domainCmp = compareText(a.frontmatter.domain, b.frontmatter.domain);
    if (domainCmp !== 0) return domainCmp;
    const orderCmp = a.frontmatter.order - b.frontmatter.order;
    if (orderCmp !== 0) return orderCmp;
    return compareText(a.frontmatter.id, b.frontmatter.id);
  });

  const presets = Array.from(presetMap.values()).sort((a, b) =>
    compareText(a.config.id, b.config.id),
  );

  const version = readCatalogVersion(resolvedRoot);

  function getCapabilityBundle(disciplineId: string, capabilityId: string): CapabilityBundle | undefined {
    const caps = disciplineMap.get(disciplineId)?.capabilities;
    return caps?.capabilities.find((bundle) => bundle.id === capabilityId);
  }

  function getModulesForProfile(selection: DisciplinesSelectionMap): ParsedModule[] {
    const activeIds = new Set(Object.keys(selection));
    return modules.filter((mod) => isModuleApplicableToDisciplines(mod, activeIds));
  }

  function getVisibleModules(query: VisibleModulesQuery): ParsedModule[] {
    const activeIds = new Set(Object.keys(query.disciplines));
    const unlockedDomainLevels = new Map<Domain, Level>();
    const unlockedModuleLevels = new Map<string, Level>();

    for (const [discId, entry] of Object.entries(query.disciplines)) {
      for (const cpId of entry.cherry_picks ?? []) {
        const bundle = getCapabilityBundle(discId, cpId);
        if (!bundle || !bundle.allowed_base_levels.includes(entry.level)) {
          continue;
        }
        for (const dom of bundle.unlock_domains) {
          const prev = unlockedDomainLevels.get(dom);
          unlockedDomainLevels.set(dom, prev ? maxLevel(prev, bundle.from_level) : bundle.from_level);
        }
        for (const modId of [...bundle.unlock_modules, ...bundle.auto_select_modules]) {
          const prev = unlockedModuleLevels.get(modId);
          unlockedModuleLevels.set(modId, prev ? maxLevel(prev, bundle.from_level) : bundle.from_level);
        }
      }
    }

    return modules.filter((mod) => {
      if (query.domain !== undefined && mod.frontmatter.domain !== query.domain) {
        return false;
      }
      if (!query.includeInternal && isInternalModule(mod)) {
        return false;
      }
      if (!isModuleApplicableToDisciplines(mod, activeIds)) {
        return false;
      }

      const baseLevel = computeBaseLevelForModule(mod, query.disciplines);
      if (baseLevel === null) {
        return false;
      }

      let effective = baseLevel;
      if (mod.frontmatter.domain !== "bridge") {
        const domElevation = unlockedDomainLevels.get(mod.frontmatter.domain);
        if (domElevation) {
          effective = maxLevel(effective, domElevation);
        }
      }
      const modElevation = unlockedModuleLevels.get(mod.frontmatter.id);
      if (modElevation) {
        effective = maxLevel(effective, modElevation);
      }

      return isLevelInRange(effective, mod.frontmatter.min_level, mod.frontmatter.max_level);
    });
  }

  return {
    rootDir: resolvedRoot,
    version,
    disciplines,
    modules,
    presets,
    getDiscipline(id: string) {
      return disciplineMap.get(id);
    },
    getCapabilities(disciplineId: string) {
      return disciplineMap.get(disciplineId)?.capabilities ?? undefined;
    },
    getCapabilityBundle,
    getCapabilitiesForLevel(disciplineId: string, baseLevel: Level) {
      const caps = disciplineMap.get(disciplineId)?.capabilities;
      if (!caps) {
        return [];
      }
      return caps.capabilities.filter((bundle) => bundle.allowed_base_levels.includes(baseLevel));
    },
    getModule(id: string) {
      return moduleMap.get(id);
    },
    getModulesByDomain(domain: ModuleDomain) {
      return modules.filter((mod) => mod.frontmatter.domain === domain);
    },
    getGroupsForDomain(domain: ModuleDomain) {
      const groupMinOrder = new Map<string, number>();
      for (const mod of modules) {
        if (mod.frontmatter.domain !== domain) continue;
        const current = groupMinOrder.get(mod.frontmatter.group);
        if (current === undefined || mod.frontmatter.order < current) {
          groupMinOrder.set(mod.frontmatter.group, mod.frontmatter.order);
        }
      }
      return Array.from(groupMinOrder.entries())
        .sort((a, b) => a[1] - b[1] || compareText(a[0], b[0]))
        .map(([group]) => group);
    },
    getPreset(id: string) {
      return presetMap.get(id);
    },
    getPresetsByDiscipline(disciplineId: string) {
      return [...(disciplineMap.get(disciplineId)?.presets ?? [])];
    },
    getDisciplineDeltaModule(domain: Domain, disciplineId: string) {
      const conventionalId = `${domain}/discipline/${disciplineId}`;
      return modules.find(
        (mod) =>
          mod.frontmatter.domain === domain &&
          (mod.frontmatter.discipline_delta === disciplineId ||
            mod.frontmatter.id === conventionalId),
      );
    },
    getModulesForProfile,
    getVisibleModules,
  };
}
