import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import yaml from "js-yaml";
import type { Catalog, LoadedDiscipline, LoadedPreset } from "./catalog.js";
import { parseModuleFile, type ParsedModule } from "./parser.js";
import { BRIDGE_CORE_ID, resolveSelection } from "./resolver.js";
import {
  CapabilitiesConfigSchema,
  DisciplineConfigSchema,
  LEVELS,
  PROJECT_SPEC_FILENAME,
  PresetConfigSchema,
  isStackedDomain,
  type CapabilitiesConfig,
  type Domain,
  type ModuleDomain,
} from "./schema.js";
import { PROJECT_SPEC_L2_TEMPLATE } from "./spec-templates.js";

export interface ValidationIssue {
  severity: "error" | "warning";
  code: string;
  filePath: string;
  message: string;
}

export interface ValidationReport {
  ok: boolean;
  rootDir: string;
  disciplineCount: number;
  moduleCount: number;
  presetCount: number;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export const CONTEXT_LEAK_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: "@tryout/", regex: /@tryout\//i },
  { label: "siswa@tryout", regex: /siswa@tryout/i },
  { label: "biru-langit", regex: /biru-langit/i },
  { label: "guru.domain.com", regex: /guru\.domain\.com/i },
];

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function formatZodIssues(
  issues: ReadonlyArray<{ path: Array<string | number>; message: string }>,
): string {
  return issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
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

function findYamlPath(dir: string, baseName: string): string | null {
  const yamlPath = join(dir, `${baseName}.yaml`);
  if (existsSync(yamlPath)) return yamlPath;
  const ymlPath = join(dir, `${baseName}.yml`);
  if (existsSync(ymlPath)) return ymlPath;
  return null;
}

function scanContextLeakage(filePath: string, errors: ValidationIssue[]): void {
  const lines = readFileSync(filePath, "utf8").replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    for (const pattern of CONTEXT_LEAK_PATTERNS) {
      if (pattern.regex.test(line)) {
        errors.push({
          severity: "error",
          code: "context_leakage",
          filePath,
          message: `Line ${i + 1}: forbidden project-specific keyword "${pattern.label}" detected`,
        });
      }
    }
  }
}

function detectGlobalAutoIncludeCycles(
  moduleMap: ReadonlyMap<string, ParsedModule>,
  errors: ValidationIssue[],
): void {
  const state = new Map<string, number>();
  const stack: string[] = [];
  const reportedCycles = new Set<string>();

  function dfs(id: string): void {
    state.set(id, 1);
    stack.push(id);

    const mod = moduleMap.get(id);
    if (mod) {
      for (const nextId of mod.frontmatter.auto_include) {
        if (!moduleMap.has(nextId)) {
          continue;
        }
        const nextState = state.get(nextId) ?? 0;
        if (nextState === 1) {
          const cycleStart = stack.indexOf(nextId);
          const cyclePath = [...stack.slice(cycleStart), nextId];
          const canonicalKey = [...cyclePath.slice(0, -1)].sort(compareText).join("|");
          if (!reportedCycles.has(canonicalKey)) {
            reportedCycles.add(canonicalKey);
            errors.push({
              severity: "error",
              code: "auto_include_cycle",
              filePath: mod.filePath,
              message: `Circular auto_include detected: ${cyclePath.join(" -> ")}`,
            });
          }
        } else if (nextState === 0) {
          dfs(nextId);
        }
      }
    }

    stack.pop();
    state.set(id, 2);
  }

  for (const id of Array.from(moduleMap.keys()).sort(compareText)) {
    if ((state.get(id) ?? 0) === 0) {
      dfs(id);
    }
  }
}

function validateSpecTemplateParity(
  disc: LoadedDiscipline,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  const specRoot = disc.specTemplatesDir;
  const requiredTemplates = new Set<string>();

  for (const level of LEVELS) {
    for (const specFile of disc.config.levels[level].spec_files) {
      if (level === "L2" && specFile === PROJECT_SPEC_FILENAME) {
        requiredTemplates.add(PROJECT_SPEC_L2_TEMPLATE);
      } else {
        requiredTemplates.add(`${specFile}.tmpl`);
      }
    }
  }

  const capabilitySpecFiles = new Set<string>();
  for (const bundle of disc.capabilities?.capabilities ?? []) {
    for (const specFile of bundle.unlock_spec_files) {
      capabilitySpecFiles.add(`${specFile}.tmpl`);
      requiredTemplates.add(`${specFile}.tmpl`);
    }
  }

  if (!existsSync(specRoot)) {
    if (capabilitySpecFiles.size > 0) {
      errors.push({
        severity: "error",
        code: "missing_spec_templates",
        filePath: specRoot,
        message: `Discipline "${disc.config.id}" unlocks SPEC files via capabilities.yaml, but templates/spec/ directory does not exist`,
      });
    } else {
      warnings.push({
        severity: "warning",
        code: "missing_spec_templates_dir",
        filePath: specRoot,
        message: `Discipline "${disc.config.id}" does not define templates/spec/ directory`,
      });
    }
    return;
  }

  const enDir = join(specRoot, "en");
  const idDir = join(specRoot, "id");

  if (!existsSync(enDir)) {
    errors.push({
      severity: "error",
      code: "missing_spec_lang_dir",
      filePath: enDir,
      message: `Missing English SPEC templates directory for discipline "${disc.config.id}"`,
    });
  }
  if (!existsSync(idDir)) {
    errors.push({
      severity: "error",
      code: "missing_spec_lang_dir",
      filePath: idDir,
      message: `Missing Indonesian SPEC templates directory for discipline "${disc.config.id}"`,
    });
  }
  if (!existsSync(enDir) || !existsSync(idDir)) {
    return;
  }

  const enFiles = new Set(
    readdirSync(enDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".tmpl"))
      .map((entry) => entry.name),
  );
  const idFiles = new Set(
    readdirSync(idDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".tmpl"))
      .map((entry) => entry.name),
  );

  for (const name of Array.from(enFiles).sort(compareText)) {
    if (!idFiles.has(name)) {
      errors.push({
        severity: "error",
        code: "spec_template_parity",
        filePath: join(idDir, name),
        message: `Indonesian SPEC template "${name}" is missing (present in en/ for discipline "${disc.config.id}")`,
      });
    }
  }

  for (const name of Array.from(idFiles).sort(compareText)) {
    if (!enFiles.has(name)) {
      errors.push({
        severity: "error",
        code: "spec_template_parity",
        filePath: join(enDir, name),
        message: `English SPEC template "${name}" is missing (present in id/ for discipline "${disc.config.id}")`,
      });
    }
  }

  for (const templateName of Array.from(requiredTemplates).sort(compareText)) {
    if (!enFiles.has(templateName)) {
      errors.push({
        severity: "error",
        code: "missing_required_spec_template",
        filePath: join(enDir, templateName),
        message: `Required English SPEC template "${templateName}" is missing for discipline "${disc.config.id}"`,
      });
    }
    if (!idFiles.has(templateName)) {
      errors.push({
        severity: "error",
        code: "missing_required_spec_template",
        filePath: join(idDir, templateName),
        message: `Required Indonesian SPEC template "${templateName}" is missing for discipline "${disc.config.id}"`,
      });
    }
  }
}

export function validateCatalog(target: string | Catalog): ValidationReport {
  const resolvedRoot = resolve(typeof target === "string" ? target : target.rootDir);
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (!existsSync(resolvedRoot)) {
    errors.push({
      severity: "error",
      code: "missing_root",
      filePath: resolvedRoot,
      message: `Catalog root directory does not exist: ${resolvedRoot}`,
    });
    return {
      ok: false,
      rootDir: resolvedRoot,
      disciplineCount: 0,
      moduleCount: 0,
      presetCount: 0,
      errors,
      warnings,
    };
  }

  const templateFiles = collectFiles(
    join(resolvedRoot, "templates"),
    (name) => name.endsWith(".tmpl") || name.endsWith(".md"),
  );
  for (const filePath of templateFiles) {
    scanContextLeakage(filePath, errors);
  }

  // 1. Parse all modules resiliently (catches invalid frontmatter, min_level > max_level, unbalanced level blocks)
  const moduleFiles = collectFiles(join(resolvedRoot, "modules"), (name) => name.endsWith(".md"));
  const moduleMap = new Map<string, ParsedModule>();

  for (const filePath of moduleFiles) {
    scanContextLeakage(filePath, errors);
    try {
      const mod = parseModuleFile(filePath);
      const existing = moduleMap.get(mod.frontmatter.id);
      if (existing) {
        errors.push({
          severity: "error",
          code: "duplicate_module_id",
          filePath,
          message: `Duplicate module ID "${mod.frontmatter.id}" (also defined in ${existing.filePath})`,
        });
        continue;
      }
      moduleMap.set(mod.frontmatter.id, mod);

      for (const fragment of mod.fragments) {
        if (fragment.checklist.length === 0) {
          errors.push({
            severity: "error",
            code: "empty_checklist",
            filePath,
            message: `Module "${mod.frontmatter.id}" (target: ${fragment.target}) has no checklist items`,
          });
        }
      }
    } catch (err) {
      errors.push({
        severity: "error",
        code: "invalid_module",
        filePath,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 2. Parse disciplines, capabilities, and presets resiliently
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
        errors.push({
          severity: "error",
          code: "missing_discipline_config",
          filePath: discDir,
          message: `Discipline directory "${entry.name}" is missing discipline.yaml`,
        });
        continue;
      }

      scanContextLeakage(discFilePath, errors);
      let discConfig;
      try {
        const raw = yaml.load(readFileSync(discFilePath, "utf8"));
        const parsed = DisciplineConfigSchema.safeParse(raw);
        if (!parsed.success) {
          errors.push({
            severity: "error",
            code: "invalid_discipline",
            filePath: discFilePath,
            message: `Invalid discipline config: ${formatZodIssues(parsed.error.issues)}`,
          });
          continue;
        }
        if (parsed.data.id !== entry.name) {
          errors.push({
            severity: "error",
            code: "discipline_id_mismatch",
            filePath: discFilePath,
            message: `Discipline ID "${parsed.data.id}" does not match directory name "${entry.name}"`,
          });
        }
        discConfig = parsed.data;
      } catch (err) {
        errors.push({
          severity: "error",
          code: "invalid_discipline",
          filePath: discFilePath,
          message: err instanceof Error ? err.message : String(err),
        });
        continue;
      }

      const modeIds = new Set(discConfig.modes.map((m) => m.id));
      const exposureIds = new Set(discConfig.exposures.map((e) => e.id));
      for (const level of LEVELS) {
        const levelDef = discConfig.levels[level];
        if (levelDef.default_mode && modeIds.size > 0 && !modeIds.has(levelDef.default_mode)) {
          errors.push({
            severity: "error",
            code: "invalid_discipline_ref",
            filePath: discFilePath,
            message: `Level ${level} default_mode "${levelDef.default_mode}" is not declared in modes`,
          });
        }
        if (
          levelDef.default_exposure &&
          exposureIds.size > 0 &&
          !exposureIds.has(levelDef.default_exposure)
        ) {
          errors.push({
            severity: "error",
            code: "invalid_discipline_ref",
            filePath: discFilePath,
            message: `Level ${level} default_exposure "${levelDef.default_exposure}" is not declared in exposures`,
          });
        }
      }

      const capFilePath = findYamlPath(discDir, "capabilities");
      let capabilities: CapabilitiesConfig | null = null;
      if (capFilePath) {
        scanContextLeakage(capFilePath, errors);
        try {
          const raw = yaml.load(readFileSync(capFilePath, "utf8"));
          const parsed = CapabilitiesConfigSchema.safeParse(raw);
          if (!parsed.success) {
            errors.push({
              severity: "error",
              code: "invalid_capabilities",
              filePath: capFilePath,
              message: `Invalid capabilities config: ${formatZodIssues(parsed.error.issues)}`,
            });
          } else {
            if (parsed.data.discipline !== discConfig.id) {
              errors.push({
                severity: "error",
                code: "capabilities_discipline_mismatch",
                filePath: capFilePath,
                message: `Capabilities discipline "${parsed.data.discipline}" does not match "${discConfig.id}"`,
              });
            }
            capabilities = parsed.data;
          }
        } catch (err) {
          errors.push({
            severity: "error",
            code: "invalid_capabilities",
            filePath: capFilePath,
            message: err instanceof Error ? err.message : String(err),
          });
        }
      }

      const presetFiles = collectFiles(
        join(discDir, "presets"),
        (name) => name.endsWith(".yaml") || name.endsWith(".yml"),
      );
      const discPresets: LoadedPreset[] = [];
      for (const presetPath of presetFiles) {
        scanContextLeakage(presetPath, errors);
        try {
          const raw = yaml.load(readFileSync(presetPath, "utf8"));
          const parsed = PresetConfigSchema.safeParse(raw);
          if (!parsed.success) {
            errors.push({
              severity: "error",
              code: "invalid_preset",
              filePath: presetPath,
              message: `Invalid preset schema: ${formatZodIssues(parsed.error.issues)}`,
            });
            continue;
          }
          if (parsed.data.discipline !== discConfig.id) {
            errors.push({
              severity: "error",
              code: "preset_discipline_mismatch",
              filePath: presetPath,
              message: `Preset "${parsed.data.id}" declares discipline "${parsed.data.discipline}" inside "${discConfig.id}"`,
            });
          }
          const existingPreset = presetMap.get(parsed.data.id);
          if (existingPreset) {
            errors.push({
              severity: "error",
              code: "duplicate_preset_id",
              filePath: presetPath,
              message: `Duplicate preset ID "${parsed.data.id}" (also defined in ${existingPreset.filePath})`,
            });
            continue;
          }
          const loadedPreset: LoadedPreset = { filePath: presetPath, config: parsed.data };
          presetMap.set(parsed.data.id, loadedPreset);
          discPresets.push(loadedPreset);
        } catch (err) {
          errors.push({
            severity: "error",
            code: "invalid_preset",
            filePath: presetPath,
            message: err instanceof Error ? err.message : String(err),
          });
        }
      }

      const loadedDisc: LoadedDiscipline = {
        dir: discDir,
        filePath: discFilePath,
        config: discConfig,
        capabilitiesFilePath: capFilePath,
        capabilities,
        presets: discPresets,
        specTemplatesDir: join(discDir, "templates", "spec"),
      };
      disciplineMap.set(discConfig.id, loadedDisc);
    }
  }

  const disciplines = Array.from(disciplineMap.values());
  const modules = Array.from(moduleMap.values());
  const presets = Array.from(presetMap.values());

  // 3. Verify _core presence for every represented domain
  const representedDomains = new Set<ModuleDomain>(modules.map((m) => m.frontmatter.domain));
  for (const domain of representedDomains) {
    const coreId = domain === "bridge" ? BRIDGE_CORE_ID : `${domain}/_core`;
    if (!moduleMap.has(coreId)) {
      errors.push({
        severity: "error",
        code: "missing_core",
        filePath: join(resolvedRoot, "modules"),
        message: `Missing required core module "${coreId}" for domain "${domain}"`,
      });
    }
  }

  // 4. Verify referential integrity, stacked delta integrity, and global auto_include cycles
  const knownRefs = new Set<string>();
  for (const mod of modules) {
    knownRefs.add(mod.frontmatter.id);
    for (const cap of mod.frontmatter.provides) {
      knownRefs.add(cap);
    }
  }

  for (const mod of modules) {
    for (const req of mod.frontmatter.requires) {
      if (!knownRefs.has(req)) {
        errors.push({
          severity: "error",
          code: "broken_reference",
          filePath: mod.filePath,
          message: `Module "${mod.frontmatter.id}" requires unknown module or capability "${req}"`,
        });
      }
    }
    for (const conflict of mod.frontmatter.conflicts) {
      if (!knownRefs.has(conflict)) {
        errors.push({
          severity: "error",
          code: "broken_reference",
          filePath: mod.filePath,
          message: `Module "${mod.frontmatter.id}" conflicts with unknown module or capability "${conflict}"`,
        });
      }
    }
    for (const inc of mod.frontmatter.auto_include) {
      if (!moduleMap.has(inc)) {
        errors.push({
          severity: "error",
          code: "broken_reference",
          filePath: mod.filePath,
          message: `Module "${mod.frontmatter.id}" auto_includes unknown module ID "${inc}"`,
        });
      }
    }

    if (mod.frontmatter.discipline_delta !== undefined || mod.frontmatter.group === "discipline") {
      const deltaDisc = mod.frontmatter.discipline_delta;
      if (!deltaDisc) {
        errors.push({
          severity: "error",
          code: "invalid_stacked_delta",
          filePath: mod.filePath,
          message: `Discipline delta module "${mod.frontmatter.id}" must declare discipline_delta in frontmatter`,
        });
      } else {
        if (mod.frontmatter.domain === "bridge" || !isStackedDomain(mod.frontmatter.domain)) {
          errors.push({
            severity: "error",
            code: "invalid_stacked_delta",
            filePath: mod.filePath,
            message: `Module "${mod.frontmatter.id}" declares discipline_delta on non-stacked domain "${mod.frontmatter.domain}"`,
          });
        }
        if (
          mod.frontmatter.disciplines.includes("shared") ||
          !mod.frontmatter.disciplines.includes(deltaDisc)
        ) {
          errors.push({
            severity: "error",
            code: "invalid_stacked_delta",
            filePath: mod.filePath,
            message: `Stacked delta module "${mod.frontmatter.id}" must target disciplines: [${deltaDisc}] (not shared)`,
          });
        }
        const coreMod = moduleMap.get(`${mod.frontmatter.domain}/_core`);
        if (coreMod) {
          const coreChecklist = new Set(
            coreMod.fragments.flatMap((f) => f.checklist.map((item) => item.text)),
          );
          for (const frag of mod.fragments) {
            for (const item of frag.checklist) {
              if (coreChecklist.has(item.text)) {
                warnings.push({
                  severity: "warning",
                  code: "redundant_delta_checklist",
                  filePath: mod.filePath,
                  message: `Stacked delta "${mod.frontmatter.id}" repeats _core checklist item: "${item.text}"`,
                });
              }
            }
          }
        }
      }
    }
  }

  detectGlobalAutoIncludeCycles(moduleMap, errors);

  // 5. Verify capabilities.yaml references & EN/ID SPEC template parity per discipline
  for (const disc of disciplines) {
    if (disc.capabilities && disc.capabilitiesFilePath) {
      for (const bundle of disc.capabilities.capabilities) {
        for (const modId of [...bundle.unlock_modules, ...bundle.auto_select_modules]) {
          if (!moduleMap.has(modId)) {
            errors.push({
              severity: "error",
              code: "broken_capability_ref",
              filePath: disc.capabilitiesFilePath,
              message: `Cherry-pick capability "${bundle.id}" references unknown module "${modId}"`,
            });
          }
        }
      }
    }

    validateSpecTemplateParity(disc, errors, warnings);
  }

  // 6. Resolve every preset through the resolver engine
  const catalogView: Catalog = {
    rootDir: resolvedRoot,
    version: "0.0.0",
    disciplines,
    modules,
    presets,
    getDiscipline: (id) => disciplineMap.get(id),
    getCapabilities: (discId) => disciplineMap.get(discId)?.capabilities ?? undefined,
    getCapabilityBundle: (discId, cpId) =>
      disciplineMap.get(discId)?.capabilities?.capabilities.find((b) => b.id === cpId),
    getCapabilitiesForLevel: (discId, baseLevel) =>
      disciplineMap
        .get(discId)
        ?.capabilities?.capabilities.filter((b) => b.allowed_base_levels.includes(baseLevel)) ?? [],
    getModule: (id) => moduleMap.get(id),
    getModulesByDomain: (domain) => modules.filter((m) => m.frontmatter.domain === domain),
    getGroupsForDomain: (domain) =>
      Array.from(
        new Set(modules.filter((m) => m.frontmatter.domain === domain).map((m) => m.frontmatter.group)),
      ),
    getPreset: (id) => presetMap.get(id),
    getPresetsByDiscipline: (discId) => [...(disciplineMap.get(discId)?.presets ?? [])],
    getDisciplineDeltaModule: (domain: Domain, discId: string) =>
      modules.find(
        (m) =>
          m.frontmatter.domain === domain &&
          (m.frontmatter.discipline_delta === discId ||
            m.frontmatter.id === `${domain}/discipline/${discId}`),
      ),
    getModulesForProfile: () => modules,
    getVisibleModules: () => modules,
  };

  for (const preset of presets) {
    const resolved = resolveSelection(catalogView, {
      disciplines: {
        [preset.config.discipline]: {
          level: preset.config.level,
          ...(preset.config.mode ? { mode: preset.config.mode } : {}),
          ...(preset.config.exposure ? { exposure: preset.config.exposure } : {}),
          cherry_picks: preset.config.cherry_picks,
        },
      },
      activeDomains: preset.config.domains,
      selectedModuleIds: preset.config.modules,
    });
    if (!resolved.ok) {
      for (const err of resolved.errors) {
        errors.push({
          severity: "error",
          code: "preset_resolution",
          filePath: preset.filePath,
          message: `Preset "${preset.config.id}": ${err.message}`,
        });
      }
    }
  }

  return {
    ok: errors.length === 0,
    rootDir: resolvedRoot,
    disciplineCount: disciplines.length,
    moduleCount: modules.length,
    presetCount: presets.length,
    errors,
    warnings,
  };
}
