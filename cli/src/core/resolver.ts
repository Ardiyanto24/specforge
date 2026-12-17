import {
  computeBaseLevelForModule,
  isModuleApplicableToDisciplines,
  type Catalog,
  type DisciplinesSelectionMap,
} from "./catalog.js";
import { formatRequirementLabel } from "./groups.js";
import { DEFAULT_LANG, getMessages, type Lang } from "./i18n.js";
import type { ParsedModule } from "./parser.js";
import {
  DOMAINS,
  isLevelInRange,
  maxLevel,
  type CapabilityBundle,
  type DisciplineProfileEntry,
  type Domain,
  type Level,
} from "./schema.js";

export const BRIDGE_CORE_ID = "bridges/conventions/_core";
const MAX_AUTO_INCLUDE_PASSES = 20;

export interface ResolveInput {
  disciplines: DisciplinesSelectionMap;
  activeDomains: readonly Domain[];
  selectedModuleIds: readonly string[];
  lang?: Lang;
}

export interface ActiveCherryPick {
  discipline: string;
  bundle: CapabilityBundle;
}

export interface ResolutionWarning {
  code: "cherry_pick_threshold";
  discipline: string;
  baseLevel: Level;
  fromLevel: Level;
  count: number;
  cherryPickIds: string[];
  message: string;
}

export interface ResolutionError {
  code:
    | "unknown_discipline"
    | "unknown_cherry_pick"
    | "invalid_cherry_pick_level"
    | "unknown_module"
    | "incompatible_discipline"
    | "inactive_domain"
    | "level_out_of_range"
    | "missing_core"
    | "auto_include_cycle"
    | "missing_requirement"
    | "conflict";
  moduleId?: string;
  target?: string;
  message: string;
}

export interface ResolveResult {
  ok: boolean;
  disciplines: Record<string, DisciplineProfileEntry>;
  activeDomains: Domain[];
  activeCherryPicks: ActiveCherryPick[];
  selected: string[];
  autoIncluded: string[];
  resolved: ParsedModule[];
  resolvedIds: string[];
  effectiveLevels: Record<string, Level>;
  domainEffectiveLevels: Partial<Record<Domain, Level>>;
  warnings: ResolutionWarning[];
  errors: ResolutionError[];
}

export interface CompatibleOptionsInput {
  disciplines: DisciplinesSelectionMap;
  activeDomains: readonly Domain[];
  currentSelection: readonly string[];
  candidates: readonly ParsedModule[];
  lang?: Lang;
}

export interface CompatibleOptionResult {
  compatible: ParsedModule[];
  incompatible: Array<{ module: ParsedModule; reasons: string[] }>;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isDomainActive(mod: ParsedModule, activeSet: ReadonlySet<Domain>): boolean {
  return mod.frontmatter.domain === "bridge" || activeSet.has(mod.frontmatter.domain);
}

function normalizeDisciplines(
  input: DisciplinesSelectionMap,
): Record<string, DisciplineProfileEntry> {
  const result: Record<string, DisciplineProfileEntry> = {};
  for (const id of Object.keys(input).sort(compareText)) {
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

function getHighestDisciplineLevel(disciplines: Record<string, DisciplineProfileEntry>): Level {
  let highest: Level = "L1";
  for (const entry of Object.values(disciplines)) {
    highest = maxLevel(highest, entry.level);
  }
  return highest;
}

interface CherryPickContext {
  activeCherryPicks: ActiveCherryPick[];
  unlockedDomains: Set<Domain>;
  unlockedDomainLevels: Map<Domain, Level>;
  unlockedModuleLevels: Map<string, Level>;
  warnings: ResolutionWarning[];
  errors: ResolutionError[];
}

function collectCherryPickContext(
  catalog: Catalog,
  disciplines: Record<string, DisciplineProfileEntry>,
  lang: Lang,
): CherryPickContext {
  const messages = getMessages(lang);
  const activeCherryPicks: ActiveCherryPick[] = [];
  const unlockedDomains = new Set<Domain>();
  const unlockedDomainLevels = new Map<Domain, Level>();
  const unlockedModuleLevels = new Map<string, Level>();
  const warnings: ResolutionWarning[] = [];
  const errors: ResolutionError[] = [];

  for (const [discId, entry] of Object.entries(disciplines)) {
    const loadedDisc = catalog.getDiscipline(discId);
    if (!loadedDisc) {
      errors.push({
        code: "unknown_discipline",
        target: discId,
        message: messages.errors.unknownDiscipline(discId),
      });
      continue;
    }

    const byFromLevel = new Map<Level, string[]>();
    const threshold = loadedDisc.capabilities?.guardrail.warning_threshold ?? 3;

    for (const cpId of entry.cherry_picks) {
      const bundle = catalog.getCapabilityBundle(discId, cpId);
      if (!bundle) {
        errors.push({
          code: "unknown_cherry_pick",
          target: cpId,
          message: `Unknown cherry-pick capability "${cpId}" for discipline "${discId}"`,
        });
        continue;
      }
      if (!bundle.allowed_base_levels.includes(entry.level)) {
        errors.push({
          code: "invalid_cherry_pick_level",
          target: cpId,
          message: `Cherry-pick "${cpId}" (from ${bundle.from_level}) is only allowed on base level(s) ${bundle.allowed_base_levels.join(", ")}, not ${entry.level}`,
        });
        continue;
      }

      activeCherryPicks.push({ discipline: discId, bundle });

      const group = byFromLevel.get(bundle.from_level) ?? [];
      group.push(cpId);
      byFromLevel.set(bundle.from_level, group);

      for (const dom of bundle.unlock_domains) {
        unlockedDomains.add(dom);
        const prev = unlockedDomainLevels.get(dom);
        unlockedDomainLevels.set(dom, prev ? maxLevel(prev, bundle.from_level) : bundle.from_level);
      }

      for (const modId of [...bundle.unlock_modules, ...bundle.auto_select_modules]) {
        const prev = unlockedModuleLevels.get(modId);
        unlockedModuleLevels.set(modId, prev ? maxLevel(prev, bundle.from_level) : bundle.from_level);
      }
    }

    for (const [fromLevel, ids] of byFromLevel.entries()) {
      if (ids.length >= threshold) {
        warnings.push({
          code: "cherry_pick_threshold",
          discipline: discId,
          baseLevel: entry.level,
          fromLevel,
          count: ids.length,
          cherryPickIds: ids,
          message: messages.warnings.cherryPickThreshold(ids.length, fromLevel, entry.level),
        });
      }
    }
  }

  return {
    activeCherryPicks,
    unlockedDomains,
    unlockedDomainLevels,
    unlockedModuleLevels,
    warnings,
    errors,
  };
}

function computeEffectiveLevel(
  mod: ParsedModule,
  disciplines: Record<string, DisciplineProfileEntry>,
  unlockedDomainLevels: ReadonlyMap<Domain, Level>,
  unlockedModuleLevels: ReadonlyMap<string, Level>,
): Level {
  const base = computeBaseLevelForModule(mod, disciplines) ?? getHighestDisciplineLevel(disciplines);
  let effective = base;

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

  return effective;
}

function detectAutoIncludeCycle(
  catalog: Catalog,
  startIds: readonly string[],
  activeSet: ReadonlySet<Domain>,
  activeDisciplineIds: ReadonlySet<string>,
): string[] | null {
  const state = new Map<string, number>();
  const stack: string[] = [];

  function dfs(id: string): string[] | null {
    state.set(id, 1);
    stack.push(id);

    const mod = catalog.getModule(id);
    if (mod) {
      for (const nextId of mod.frontmatter.auto_include) {
        const nextMod = catalog.getModule(nextId);
        if (
          !nextMod ||
          !isDomainActive(nextMod, activeSet) ||
          !isModuleApplicableToDisciplines(nextMod, activeDisciplineIds)
        ) {
          continue;
        }
        const nextState = state.get(nextId) ?? 0;
        if (nextState === 1) {
          const cycleStart = stack.indexOf(nextId);
          return [...stack.slice(cycleStart), nextId];
        }
        if (nextState === 0) {
          const found = dfs(nextId);
          if (found) return found;
        }
      }
    }

    stack.pop();
    state.set(id, 2);
    return null;
  }

  for (const id of startIds) {
    if ((state.get(id) ?? 0) === 0) {
      const cycle = dfs(id);
      if (cycle) return cycle;
    }
  }
  return null;
}

function collectSatisfiedTokens(modules: readonly ParsedModule[]): Set<string> {
  const tokens = new Set<string>();
  for (const mod of modules) {
    tokens.add(mod.frontmatter.id);
    for (const cap of mod.frontmatter.provides) {
      tokens.add(cap);
    }
  }
  return tokens;
}

function findConflictsBetween(a: ParsedModule, b: ParsedModule): string | null {
  if (a.frontmatter.id === b.frontmatter.id) {
    return null;
  }
  const bTokens = new Set([b.frontmatter.id, ...b.frontmatter.provides]);
  for (const ref of a.frontmatter.conflicts) {
    if (bTokens.has(ref)) {
      return `"${a.frontmatter.id}" conflicts with "${b.frontmatter.id}" (rule: ${ref})`;
    }
  }
  const aTokens = new Set([a.frontmatter.id, ...a.frontmatter.provides]);
  for (const ref of b.frontmatter.conflicts) {
    if (aTokens.has(ref)) {
      return `"${b.frontmatter.id}" conflicts with "${a.frontmatter.id}" (rule: ${ref})`;
    }
  }
  return null;
}

export function resolveSelection(catalog: Catalog, input: ResolveInput): ResolveResult {
  const lang = input.lang ?? DEFAULT_LANG;
  const disciplines = normalizeDisciplines(input.disciplines);
  const activeDisciplineIds = new Set(Object.keys(disciplines));
  const sortedDisciplineIds = Object.keys(disciplines).sort(compareText);
  const selected = Array.from(new Set(input.selectedModuleIds));

  const cpContext = collectCherryPickContext(catalog, disciplines, lang);
  const errors: ResolutionError[] = [...cpContext.errors];
  const warnings: ResolutionWarning[] = [...cpContext.warnings];

  const activeSet = new Set<Domain>([...input.activeDomains, ...cpContext.unlockedDomains]);
  const activeDomains = DOMAINS.filter((domain) => activeSet.has(domain));

  const resolvedMap = new Map<string, ParsedModule>();
  const autoIncludedSet = new Set<string>();
  const effectiveLevelMap = new Map<string, Level>();
  const domainEffectiveLevels: Partial<Record<Domain, Level>> = {};
  const highestBaseLevel = getHighestDisciplineLevel(disciplines);

  for (const domain of activeDomains) {
    const domElevation = cpContext.unlockedDomainLevels.get(domain);
    domainEffectiveLevels[domain] = domElevation
      ? maxLevel(highestBaseLevel, domElevation)
      : highestBaseLevel;
  }

  for (const id of selected) {
    const mod = catalog.getModule(id);
    if (!mod) {
      errors.push({
        code: "unknown_module",
        moduleId: id,
        message: `Unknown module ID: "${id}"`,
      });
      continue;
    }
    if (!isModuleApplicableToDisciplines(mod, activeDisciplineIds)) {
      errors.push({
        code: "incompatible_discipline",
        moduleId: id,
        target: mod.frontmatter.disciplines.join(", "),
        message: `Module "${id}" requires discipline(s) [${mod.frontmatter.disciplines.join(", ")}]`,
      });
      continue;
    }
    if (!isDomainActive(mod, activeSet)) {
      errors.push({
        code: "inactive_domain",
        moduleId: id,
        target: mod.frontmatter.domain,
        message: `Module "${id}" belongs to inactive domain "${mod.frontmatter.domain}"`,
      });
      continue;
    }

    const effective = computeEffectiveLevel(
      mod,
      disciplines,
      cpContext.unlockedDomainLevels,
      cpContext.unlockedModuleLevels,
    );
    if (!isLevelInRange(effective, mod.frontmatter.min_level, mod.frontmatter.max_level)) {
      errors.push({
        code: "level_out_of_range",
        moduleId: id,
        target: `${mod.frontmatter.min_level}..${mod.frontmatter.max_level}`,
        message: `Module "${id}" requires level ${mod.frontmatter.min_level}..${mod.frontmatter.max_level}, but effective level is ${effective}`,
      });
      continue;
    }

    resolvedMap.set(id, mod);
    effectiveLevelMap.set(id, effective);
  }

  for (const domain of activeDomains) {
    const coreId = `${domain}/_core`;
    const coreMod = catalog.getModule(coreId);
    if (!coreMod) {
      errors.push({
        code: "missing_core",
        moduleId: coreId,
        target: domain,
        message: `Missing required core module "${coreId}" for active domain "${domain}"`,
      });
    } else {
      const effective = computeEffectiveLevel(
        coreMod,
        disciplines,
        cpContext.unlockedDomainLevels,
        cpContext.unlockedModuleLevels,
      );
      if (!isLevelInRange(effective, coreMod.frontmatter.min_level, coreMod.frontmatter.max_level)) {
        errors.push({
          code: "level_out_of_range",
          moduleId: coreId,
          target: `${coreMod.frontmatter.min_level}..${coreMod.frontmatter.max_level}`,
          message: `Core module "${coreId}" requires level ${coreMod.frontmatter.min_level}..${coreMod.frontmatter.max_level}, but effective level is ${effective}`,
        });
      } else {
        if (!resolvedMap.has(coreId)) {
          resolvedMap.set(coreId, coreMod);
          autoIncludedSet.add(coreId);
        }
        effectiveLevelMap.set(coreId, effective);
        domainEffectiveLevels[domain] = maxLevel(
          domainEffectiveLevels[domain] ?? effective,
          effective,
        );
      }
    }

    for (const discId of sortedDisciplineIds) {
      const deltaMod = catalog.getDisciplineDeltaModule(domain, discId);
      if (!deltaMod) {
        continue;
      }
      const discEntry = disciplines[discId]!;
      let effective = discEntry.level;
      const domElevation = cpContext.unlockedDomainLevels.get(domain);
      if (domElevation) {
        effective = maxLevel(effective, domElevation);
      }
      const modElevation = cpContext.unlockedModuleLevels.get(deltaMod.frontmatter.id);
      if (modElevation) {
        effective = maxLevel(effective, modElevation);
      }

      if (!isLevelInRange(effective, deltaMod.frontmatter.min_level, deltaMod.frontmatter.max_level)) {
        continue;
      }
      if (!resolvedMap.has(deltaMod.frontmatter.id)) {
        resolvedMap.set(deltaMod.frontmatter.id, deltaMod);
        autoIncludedSet.add(deltaMod.frontmatter.id);
      }
      effectiveLevelMap.set(deltaMod.frontmatter.id, effective);
    }
  }

  for (const activeCp of cpContext.activeCherryPicks) {
    for (const modId of activeCp.bundle.auto_select_modules) {
      const mod = catalog.getModule(modId);
      if (!mod) {
        errors.push({
          code: "unknown_module",
          moduleId: activeCp.bundle.id,
          target: modId,
          message: `Cherry-pick "${activeCp.bundle.id}" references unknown module "${modId}"`,
        });
        continue;
      }
      if (!isModuleApplicableToDisciplines(mod, activeDisciplineIds)) {
        continue;
      }
      if (!isDomainActive(mod, activeSet)) {
        continue;
      }

      const effective = computeEffectiveLevel(
        mod,
        disciplines,
        cpContext.unlockedDomainLevels,
        cpContext.unlockedModuleLevels,
      );
      if (!isLevelInRange(effective, mod.frontmatter.min_level, mod.frontmatter.max_level)) {
        errors.push({
          code: "level_out_of_range",
          moduleId: modId,
          target: `${mod.frontmatter.min_level}..${mod.frontmatter.max_level}`,
          message: `Auto-selected cherry-pick module "${modId}" requires ${mod.frontmatter.min_level}..${mod.frontmatter.max_level}, effective level is ${effective}`,
        });
        continue;
      }

      if (!resolvedMap.has(modId)) {
        resolvedMap.set(modId, mod);
        autoIncludedSet.add(modId);
      }
      const prev = effectiveLevelMap.get(modId);
      effectiveLevelMap.set(modId, prev ? maxLevel(prev, effective) : effective);
    }
  }

  const cycle = detectAutoIncludeCycle(
    catalog,
    Array.from(resolvedMap.keys()),
    activeSet,
    activeDisciplineIds,
  );
  if (cycle) {
    errors.push({
      code: "auto_include_cycle",
      moduleId: cycle[0],
      message: `Circular auto_include detected: ${cycle.join(" -> ")}`,
    });
  } else {
    for (let pass = 0; pass < MAX_AUTO_INCLUDE_PASSES; pass += 1) {
      let addedInPass = false;
      const snapshot = Array.from(resolvedMap.values());

      for (const mod of snapshot) {
        const parentLevel = effectiveLevelMap.get(mod.frontmatter.id) ?? highestBaseLevel;
        for (const incId of mod.frontmatter.auto_include) {
          const incMod = catalog.getModule(incId);
          if (!incMod) {
            errors.push({
              code: "unknown_module",
              moduleId: mod.frontmatter.id,
              target: incId,
              message: `Module "${mod.frontmatter.id}" auto_includes unknown module "${incId}"`,
            });
            continue;
          }
          if (
            !isDomainActive(incMod, activeSet) ||
            !isModuleApplicableToDisciplines(incMod, activeDisciplineIds)
          ) {
            continue;
          }

          const baseIncLevel = computeEffectiveLevel(
            incMod,
            disciplines,
            cpContext.unlockedDomainLevels,
            cpContext.unlockedModuleLevels,
          );
          const inheritedLevel = maxLevel(baseIncLevel, parentLevel);
          if (!isLevelInRange(inheritedLevel, incMod.frontmatter.min_level, incMod.frontmatter.max_level)) {
            errors.push({
              code: "level_out_of_range",
              moduleId: incId,
              target: `${incMod.frontmatter.min_level}..${incMod.frontmatter.max_level}`,
              message: `Auto-included module "${incId}" requires ${incMod.frontmatter.min_level}..${incMod.frontmatter.max_level}, effective level is ${inheritedLevel}`,
            });
            continue;
          }

          if (!resolvedMap.has(incId)) {
            resolvedMap.set(incId, incMod);
            autoIncludedSet.add(incId);
            effectiveLevelMap.set(incId, inheritedLevel);
            addedInPass = true;
          } else {
            const prev = effectiveLevelMap.get(incId);
            if (!prev || maxLevel(prev, inheritedLevel) !== prev) {
              effectiveLevelMap.set(incId, prev ? maxLevel(prev, inheritedLevel) : inheritedLevel);
            }
          }
        }
      }

      if (!addedInPass) {
        break;
      }
    }
  }

  const activeBridges = Array.from(resolvedMap.values()).filter(
    (mod) => mod.frontmatter.domain === "bridge",
  );
  if (activeBridges.length > 0 && !resolvedMap.has(BRIDGE_CORE_ID)) {
    const bridgeCore = catalog.getModule(BRIDGE_CORE_ID);
    if (!bridgeCore) {
      errors.push({
        code: "missing_core",
        moduleId: BRIDGE_CORE_ID,
        target: "bridge",
        message: `Missing required bridge core module "${BRIDGE_CORE_ID}"`,
      });
    } else {
      let bridgeLevel = highestBaseLevel;
      for (const b of activeBridges) {
        const bLevel = effectiveLevelMap.get(b.frontmatter.id);
        if (bLevel) {
          bridgeLevel = maxLevel(bridgeLevel, bLevel);
        }
      }
      resolvedMap.set(BRIDGE_CORE_ID, bridgeCore);
      autoIncludedSet.add(BRIDGE_CORE_ID);
      effectiveLevelMap.set(BRIDGE_CORE_ID, bridgeLevel);
    }
  }

  const resolved = Array.from(resolvedMap.values()).sort((a, b) => {
    const domainCmp = compareText(a.frontmatter.domain, b.frontmatter.domain);
    if (domainCmp !== 0) return domainCmp;
    const orderCmp = a.frontmatter.order - b.frontmatter.order;
    if (orderCmp !== 0) return orderCmp;
    return compareText(a.frontmatter.id, b.frontmatter.id);
  });

  const satisfied = collectSatisfiedTokens(resolved);

  for (const mod of resolved) {
    for (const req of mod.frontmatter.requires) {
      if (!satisfied.has(req)) {
        errors.push({
          code: "missing_requirement",
          moduleId: mod.frontmatter.id,
          target: req,
          message: `Module "${mod.frontmatter.id}" requires "${req}" which is not satisfied`,
        });
      }
    }
  }

  const reportedPairs = new Set<string>();
  for (let i = 0; i < resolved.length; i += 1) {
    const a = resolved[i]!;
    for (let j = i + 1; j < resolved.length; j += 1) {
      const b = resolved[j]!;
      const conflictMsg = findConflictsBetween(a, b);
      if (conflictMsg) {
        const pairKey = [a.frontmatter.id, b.frontmatter.id].sort(compareText).join("|");
        if (!reportedPairs.has(pairKey)) {
          reportedPairs.add(pairKey);
          errors.push({
            code: "conflict",
            moduleId: a.frontmatter.id,
            target: b.frontmatter.id,
            message: conflictMsg,
          });
        }
      }
    }
  }

  const effectiveLevels: Record<string, Level> = {};
  for (const mod of resolved) {
    effectiveLevels[mod.frontmatter.id] =
      effectiveLevelMap.get(mod.frontmatter.id) ?? highestBaseLevel;
  }

  return {
    ok: errors.length === 0,
    disciplines,
    activeDomains,
    activeCherryPicks: cpContext.activeCherryPicks,
    selected,
    autoIncluded: Array.from(autoIncludedSet).sort(compareText),
    resolved,
    resolvedIds: resolved.map((m) => m.frontmatter.id),
    effectiveLevels,
    domainEffectiveLevels,
    warnings,
    errors,
  };
}

export function getCompatibleOptions(
  catalog: Catalog,
  input: CompatibleOptionsInput,
): CompatibleOptionResult {
  const lang = input.lang ?? DEFAULT_LANG;
  const disciplines = normalizeDisciplines(input.disciplines);
  const activeDisciplineIds = new Set(Object.keys(disciplines));
  const cpContext = collectCherryPickContext(catalog, disciplines, lang);
  const activeSet = new Set<Domain>([...input.activeDomains, ...cpContext.unlockedDomains]);

  const base = resolveSelection(catalog, {
    disciplines,
    activeDomains: input.activeDomains,
    selectedModuleIds: input.currentSelection,
    lang,
  });

  const compatible: ParsedModule[] = [];
  const incompatible: Array<{ module: ParsedModule; reasons: string[] }> = [];

  for (const candidate of input.candidates) {
    const reasons: string[] = [];

    if (!isModuleApplicableToDisciplines(candidate, activeDisciplineIds)) {
      reasons.push(`Not available for discipline(s): ${Object.keys(disciplines).join(", ")}`);
    }

    if (!isDomainActive(candidate, activeSet)) {
      reasons.push(`Domain "${candidate.frontmatter.domain}" is not active`);
    }

    const effective = computeEffectiveLevel(
      candidate,
      disciplines,
      cpContext.unlockedDomainLevels,
      cpContext.unlockedModuleLevels,
    );
    if (!isLevelInRange(effective, candidate.frontmatter.min_level, candidate.frontmatter.max_level)) {
      reasons.push(
        `Requires level ${candidate.frontmatter.min_level}..${candidate.frontmatter.max_level} (current: ${effective})`,
      );
    }

    const candidateBundle: ParsedModule[] = [candidate];
    for (const incId of candidate.frontmatter.auto_include) {
      const incMod = catalog.getModule(incId);
      if (
        incMod &&
        isDomainActive(incMod, activeSet) &&
        isModuleApplicableToDisciplines(incMod, activeDisciplineIds)
      ) {
        candidateBundle.push(incMod);
      }
    }

    for (const existing of base.resolved) {
      for (const candMod of candidateBundle) {
        const conflict = findConflictsBetween(candMod, existing);
        if (conflict) {
          reasons.push(conflict);
        }
      }
    }

    const availableTokens = collectSatisfiedTokens([...base.resolved, ...candidateBundle]);
    for (const req of candidate.frontmatter.requires) {
      if (!availableTokens.has(req)) {
        reasons.push(`Requires ${formatRequirementLabel(req, lang)}`);
      }
    }

    if (reasons.length === 0) {
      compatible.push(candidate);
    } else {
      incompatible.push({ module: candidate, reasons });
    }
  }

  return { compatible, incompatible };
}
