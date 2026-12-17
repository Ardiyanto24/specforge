import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { loadCatalog } from "../core/catalog.js";
import { compileGuides } from "../core/compiler.js";
import { generateMarkdownForm } from "../core/form.js";
import {
  normalizeOutDir,
  readManifest,
  readProfile,
  writeAgentsMd,
  writeGeneratedGuides,
  writeManifest,
  writeProfile,
} from "../core/generators.js";
import { DEFAULT_LANG, getMessages, parseLang, type Lang } from "../core/i18n.js";
import { getWorkspacePaths, resolvePackageRoot } from "../core/paths.js";
import { resolveSelection } from "../core/resolver.js";
import {
  DOMAINS,
  LevelSchema,
  compareLevels,
  isLevelInRange,
  type DisciplineProfileEntry,
  type Domain,
  type Level,
  type ProfileConfig,
} from "../core/schema.js";
import {
  deriveProfileDomains,
  generateSpecChecklist,
  getHighestProfileLevel,
} from "../core/spec-checklist.js";
import { normalizeSpecDir, writeSpecTemplates } from "../core/spec-templates.js";
import {
  defaultIO,
  error,
  formatResolutionErrors,
  formatResolutionWarnings,
  heading,
  info,
  success,
  warn,
  type CommandIO,
} from "../ui/format.js";
import { runWizard, type PromptAdapter } from "../ui/wizard.js";
import { parseCsv, parseDomainsCsv } from "./init.js";

export interface ReconfigureCommandOptions {
  projectRoot?: string;
  catalogDir?: string;
  add?: string;
  remove?: string;
  domains?: string;
  discipline?: string;
  level?: string;
  mode?: string;
  exposure?: string;
  cherryPick?: string | string[];
  removeCherryPick?: string | string[];
  out?: string;
  specDir?: string;
  lang?: string;
  yes?: boolean;
  forceAgents?: boolean;
  io?: CommandIO;
  prompts?: PromptAdapter;
}

function cloneDisciplines(
  input: Readonly<Record<string, DisciplineProfileEntry>>,
): Record<string, DisciplineProfileEntry> {
  const out: Record<string, DisciplineProfileEntry> = {};
  for (const [id, entry] of Object.entries(input)) {
    out[id] = {
      level: entry.level,
      ...(entry.mode ? { mode: entry.mode } : {}),
      ...(entry.exposure ? { exposure: entry.exposure } : {}),
      cherry_picks: [...entry.cherry_picks],
    };
  }
  return out;
}

export async function runReconfigure(options: ReconfigureCommandOptions = {}): Promise<number> {
  const io = options.io ?? defaultIO;
  const projectRoot = resolve(options.projectRoot ?? process.cwd());
  const workspace = getWorkspacePaths(projectRoot);
  const catalogDir =
    options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();

  let explicitLang: Lang | undefined;
  if (options.lang !== undefined) {
    try {
      explicitLang = parseLang(options.lang, DEFAULT_LANG);
    } catch (err) {
      io.stderr(error(err instanceof Error ? err.message : String(err)));
      return 1;
    }
  }

  let manifest;
  try {
    manifest = readManifest(projectRoot);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  if (!manifest) {
    const errLang = explicitLang ?? DEFAULT_LANG;
    io.stderr(error(getMessages(errLang).errors.missingManifest(workspace.manifestPath)));
    return 1;
  }

  let existingProfile: ProfileConfig | null = null;
  try {
    existingProfile = readProfile(projectRoot);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  let catalog;
  try {
    catalog = loadCatalog(catalogDir);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  const prevLang: Lang = manifest.lang ?? existingProfile?.lang ?? DEFAULT_LANG;
  const nextLang: Lang = explicitLang ?? prevLang;
  const messages = getMessages(nextLang);

  const hasCherryPickFlag =
    parseCsv(options.cherryPick).length > 0 || parseCsv(options.removeCherryPick).length > 0;
  const nonInteractive = Boolean(
    options.yes ||
      options.add ||
      options.remove ||
      options.domains ||
      options.level ||
      options.mode ||
      options.exposure ||
      hasCherryPickFlag ||
      options.out ||
      options.specDir ||
      options.lang ||
      options.forceAgents,
  );

  let nextDisciplines = cloneDisciplines(manifest.disciplines);
  let nextDomains: Domain[] = [...manifest.domains];
  let nextSelected: string[] = [...manifest.selected];
  let nextOutDir = normalizeOutDir(manifest.outDir);
  let nextSpecDir = normalizeSpecDir(manifest.specDir);
  let nextPreset: string | null = manifest.preset;

  const prevHighestLevel = getHighestProfileLevel(manifest.disciplines);
  const primaryDiscipline =
    options.discipline ??
    Object.keys(nextDisciplines).sort((a, b) => a.localeCompare(b, "en"))[0] ??
    "web";

  let levelUpgradedFrom: Level | null = null;
  let levelChanged = false;
  let cherryPicksChanged = false;

  if (nonInteractive) {
    const targetDisc = nextDisciplines[primaryDiscipline];
    const loadedDisc = catalog.getDiscipline(primaryDiscipline);
    if (!loadedDisc) {
      io.stderr(error(messages.errors.unknownDiscipline(primaryDiscipline)));
      return 1;
    }

    const baseEntry: DisciplineProfileEntry = targetDisc ?? {
      level: prevHighestLevel,
      cherry_picks: [],
    };
    const prevLevel = baseEntry.level;

    if (options.level) {
      const parsedLevel = LevelSchema.safeParse(options.level.toUpperCase());
      if (!parsedLevel.success) {
        io.stderr(error(`Invalid level "${options.level}". Expected L1, L2, L3, or L4.`));
        return 1;
      }
      const newLevel = parsedLevel.data;
      if (newLevel !== prevLevel) {
        levelChanged = true;
        nextPreset = null;
        if (compareLevels(newLevel, prevLevel) > 0) {
          levelUpgradedFrom = prevLevel;
        }
      }

      baseEntry.level = newLevel;

      // Keep existing mode if valid at newLevel, otherwise adopt default_mode for newLevel.
      const matchedMode = baseEntry.mode
        ? loadedDisc.config.modes.find((m) => m.id === baseEntry.mode)
        : undefined;
      if (!matchedMode || !isLevelInRange(newLevel, matchedMode.min_level, matchedMode.max_level)) {
        const defaultMode = loadedDisc.config.levels[newLevel].default_mode;
        if (defaultMode) {
          baseEntry.mode = defaultMode;
        } else {
          delete baseEntry.mode;
        }
      }

      if (compareLevels(newLevel, "L3") >= 0) {
        if (!baseEntry.exposure && loadedDisc.config.levels[newLevel].default_exposure) {
          baseEntry.exposure = loadedDisc.config.levels[newLevel].default_exposure;
        }
      } else {
        delete baseEntry.exposure;
      }

      // Drop cherry-picks that are now native at the new level or no longer valid for newLevel.
      const remainingCp = baseEntry.cherry_picks.filter((cpId) => {
        const bundle = catalog.getCapabilityBundle(primaryDiscipline, cpId);
        return bundle ? bundle.allowed_base_levels.includes(newLevel) : false;
      });
      if (remainingCp.length !== baseEntry.cherry_picks.length) {
        cherryPicksChanged = true;
        baseEntry.cherry_picks = remainingCp;
      }
    }

    if (options.mode) {
      baseEntry.mode = options.mode;
      nextPreset = null;
    }

    if (options.exposure) {
      baseEntry.exposure = options.exposure;
      nextPreset = null;
    }

    const cpToggles = parseCsv(options.cherryPick);
    const cpRemovals = new Set(parseCsv(options.removeCherryPick));
    if (cpToggles.length > 0 || cpRemovals.size > 0) {
      const cpSet = new Set(baseEntry.cherry_picks);
      const removedCpIds: string[] = [];

      for (const rawId of cpToggles) {
        if (rawId.startsWith("-")) {
          const id = rawId.slice(1);
          if (cpSet.delete(id)) {
            removedCpIds.push(id);
          }
        } else if (cpSet.has(rawId)) {
          cpSet.delete(rawId);
          removedCpIds.push(rawId);
        } else {
          cpSet.add(rawId);
        }
      }

      for (const remId of cpRemovals) {
        if (cpSet.delete(remId)) {
          removedCpIds.push(remId);
        }
      }

      baseEntry.cherry_picks = Array.from(cpSet);
      cherryPicksChanged = true;
      nextPreset = null;

      // Remove unlocked domains and modules that belonged exclusively to toggled-off cherry-picks.
      if (removedCpIds.length > 0) {
        const remainingUnlockedDomains = new Set<Domain>();
        for (const activeCpId of baseEntry.cherry_picks) {
          const activeBundle = catalog.getCapabilityBundle(primaryDiscipline, activeCpId);
          if (!activeBundle) continue;
          for (const dom of activeBundle.unlock_domains) {
            remainingUnlockedDomains.add(dom);
          }
        }
        const nativeDomains = new Set<Domain>([
          ...loadedDisc.config.levels[baseEntry.level].active_domains,
          ...loadedDisc.config.levels[baseEntry.level].conditional_domains,
        ]);
        const domainsToPrune = new Set<Domain>();
        const modulesToPrune = new Set<string>();

        for (const cpId of removedCpIds) {
          const bundle = catalog.getCapabilityBundle(primaryDiscipline, cpId);
          if (!bundle) continue;
          for (const dom of bundle.unlock_domains) {
            if (!remainingUnlockedDomains.has(dom) && !nativeDomains.has(dom)) {
              domainsToPrune.add(dom);
            }
          }
          for (const modId of [...bundle.auto_select_modules, ...bundle.unlock_modules]) {
            const mod = catalog.getModule(modId);
            if (mod && !isLevelInRange(baseEntry.level, mod.frontmatter.min_level, mod.frontmatter.max_level)) {
              modulesToPrune.add(modId);
            }
          }
        }

        if (domainsToPrune.size > 0) {
          nextDomains = nextDomains.filter((d) => !domainsToPrune.has(d));
        }
        nextSelected = nextSelected.filter((id) => {
          if (modulesToPrune.has(id)) return false;
          const mod = catalog.getModule(id);
          return !mod || mod.frontmatter.domain === "bridge" || !domainsToPrune.has(mod.frontmatter.domain);
        });
      }
    }

    nextDisciplines[primaryDiscipline] = baseEntry;

    if (options.domains) {
      const parsed = parseDomainsCsv(options.domains);
      if (parsed.error || !parsed.domains) {
        io.stderr(error(parsed.error ?? "Invalid domains"));
        return 1;
      }
      nextDomains = parsed.domains;
      const activeSet = new Set<Domain>(nextDomains);
      nextSelected = nextSelected.filter((id) => {
        const mod = catalog.getModule(id);
        return !mod || mod.frontmatter.domain === "bridge" || activeSet.has(mod.frontmatter.domain);
      });
      nextPreset = null;
    } else if (levelUpgradedFrom !== null || cherryPicksChanged) {
      const derived = deriveProfileDomains(catalog, nextDisciplines);
      const merged = new Set<Domain>([...nextDomains, ...derived]);
      nextDomains = DOMAINS.filter((d) => merged.has(d));
    }

    const toRemove = new Set(parseCsv(options.remove));
    if (toRemove.size > 0) {
      nextSelected = nextSelected.filter((id) => !toRemove.has(id));
      nextPreset = null;
    }

    const toAdd = parseCsv(options.add);
    if (toAdd.length > 0) {
      nextSelected = Array.from(new Set([...nextSelected, ...toAdd]));
      nextPreset = null;
    }

    try {
      if (options.out) {
        nextOutDir = normalizeOutDir(options.out);
      }
      if (options.specDir) {
        nextSpecDir = normalizeSpecDir(options.specDir);
      }
    } catch (err) {
      io.stderr(error(err instanceof Error ? err.message : String(err)));
      return 1;
    }
  } else {
    const wizardResult = await runWizard(catalog, {
      mode: "reconfigure",
      lang: nextLang,
      initialSelection: {
        disciplines: manifest.disciplines,
        domains: manifest.domains,
        preset: manifest.preset,
        selected: manifest.selected,
        outDir: manifest.outDir,
        specDir: manifest.specDir,
      },
      prompts: options.prompts,
    });
    if (!wizardResult) {
      return 1;
    }
    nextDisciplines = wizardResult.disciplines;
    nextDomains = wizardResult.domains;
    nextSelected = wizardResult.selected;
    try {
      nextOutDir = normalizeOutDir(wizardResult.outDir);
      nextSpecDir = normalizeSpecDir(wizardResult.specDir);
    } catch (err) {
      io.stderr(error(err instanceof Error ? err.message : String(err)));
      return 1;
    }
    nextPreset = wizardResult.preset;

    const wizardHighest = getHighestProfileLevel(nextDisciplines);
    if (wizardHighest !== prevHighestLevel) {
      levelChanged = true;
      if (compareLevels(wizardHighest, prevHighestLevel) > 0) {
        levelUpgradedFrom = prevHighestLevel;
      }
    }
  }

  const resolved = resolveSelection(catalog, {
    disciplines: nextDisciplines,
    activeDomains: nextDomains,
    selectedModuleIds: nextSelected,
    lang: nextLang,
  });

  if (!resolved.ok) {
    io.stderr(
      [error(messages.errors.resolutionFailed), formatResolutionErrors(resolved.errors)].join("\n"),
    );
    return 1;
  }

  const compiled = compileGuides({
    resolved,
    catalogVersion: catalog.version,
    presetId: nextPreset,
    specDir: nextSpecDir,
    lang: nextLang,
  });

  const writeResult = writeGeneratedGuides(projectRoot, nextOutDir, compiled);
  const manifestPath = writeManifest(projectRoot, {
    schemaVersion: 1,
    catalogVersion: catalog.version,
    lang: nextLang,
    outDir: nextOutDir,
    specDir: nextSpecDir,
    disciplines: resolved.disciplines,
    domains: resolved.activeDomains,
    preset: nextPreset,
    selected: resolved.selected,
    resolved: resolved.resolvedIds,
    generatedAt: new Date().toISOString(),
  });

  const nextHighestLevel = getHighestProfileLevel(resolved.disciplines);
  const langChanged = nextLang !== prevLang;
  const prevDomainKey = DOMAINS.filter((d) => manifest.domains.includes(d)).join(",");
  const nextDomainKey = DOMAINS.filter((d) => resolved.activeDomains.includes(d)).join(",");
  const domainsChanged = prevDomainKey !== nextDomainKey;
  const outDirChanged = normalizeOutDir(manifest.outDir) !== nextOutDir;

  const updatedProfile: ProfileConfig = {
    schema_version: 1,
    lang: nextLang,
    project_name: existingProfile?.project_name ?? basename(projectRoot),
    summary: existingProfile?.summary ?? "",
    disciplines: resolved.disciplines,
    out_dir: nextOutDir,
    spec_dir: nextSpecDir,
  };

  const lines: string[] = [heading(`${messages.cli.banner} reconfigure`)];

  if (levelUpgradedFrom !== null) {
    lines.push(success(messages.commands.reconfigure.levelUpgraded(levelUpgradedFrom, nextHighestLevel)));
  }

  const shouldSyncWorkflowArtifacts =
    existingProfile !== null ||
    levelChanged ||
    cherryPicksChanged ||
    domainsChanged ||
    langChanged;

  if (shouldSyncWorkflowArtifacts) {
    const profilePath = writeProfile(projectRoot, updatedProfile);
    lines.push(success(`${messages.common.updated}: ${profilePath}`));

    const checklistContent = generateSpecChecklist(catalog, {
      profile: updatedProfile,
      domains: resolved.activeDomains,
      lang: nextLang,
      specDir: nextSpecDir,
      outDir: nextOutDir,
    });
    mkdirSync(dirname(workspace.specChecklistPath), { recursive: true });
    writeFileSync(workspace.specChecklistPath, checklistContent, "utf8");
    lines.push(success(`${messages.common.updated}: ${workspace.specChecklistPath}`));

    const formContent = generateMarkdownForm(catalog, {
      profile: updatedProfile,
      domains: resolved.activeDomains,
      selectedModules: resolved.selected,
      presetId: nextPreset,
      lang: nextLang,
      specDir: nextSpecDir,
      outDir: nextOutDir,
    });
    writeFileSync(workspace.playbookFormPath, formContent, "utf8");
    lines.push(success(`${messages.common.updated}: ${workspace.playbookFormPath}`));

    const allCherryPicks = Object.values(resolved.disciplines).flatMap((entry) => entry.cherry_picks);
    const specResult = writeSpecTemplates({
      projectRoot,
      catalog,
      discipline: primaryDiscipline,
      level: nextHighestLevel,
      domains: resolved.activeDomains,
      cherryPicks: allCherryPicks,
      lang: nextLang,
      specDir: nextSpecDir,
      outDir: nextOutDir,
      projectName: updatedProfile.project_name,
      force: false,
    });

    if (specResult.created.length > 0) {
      lines.push(
        success(
          nextLang === "id"
            ? `Membuat ${specResult.created.length} file SPEC baru di ${nextSpecDir}/`
            : `Scaffolded ${specResult.created.length} newly required SPEC file(s) in ${nextSpecDir}/`,
        ),
      );
    }
    if (specResult.skipped.length > 0) {
      lines.push(info(messages.warnings.specFilesPreserved(specResult.skipped.length)));
    }
    if (specResult.adrDirPath) {
      lines.push(info(`ADR directory ready: ${specResult.adrDirPath}`));
    }
  }

  lines.push(
    success(
      `${messages.commands.reconfigure.recompiled(compiled.length, nextOutDir)} (${writeResult.written.length} updated, ${writeResult.unchanged.length} unchanged)`,
    ),
    success(`${messages.common.updated}: ${manifestPath}`),
  );

  if (resolved.warnings.length > 0) {
    lines.push(formatResolutionWarnings(resolved.warnings));
  }

  if (options.forceAgents) {
    const agentsResult = writeAgentsMd(projectRoot, {
      projectName: updatedProfile.project_name,
      lang: nextLang,
      outDir: nextOutDir,
      specDir: nextSpecDir,
      disciplines: resolved.disciplines,
      domains: resolved.activeDomains,
      domainEffectiveLevels: resolved.domainEffectiveLevels,
      catalogVersion: catalog.version,
      force: true,
    });
    lines.push(warn(`${messages.common.updated}: ${agentsResult.path} (--force-agents)`));
  } else if (levelChanged || domainsChanged || outDirChanged || langChanged) {
    const hint =
      nextLang === "id"
        ? `Tambahkan baris routing SPEC/GUIDE baru untuk level ${nextHighestLevel} (${resolved.activeDomains.join(", ")}).`
        : `Add new SPEC/GUIDE routing rows for level ${nextHighestLevel} (${resolved.activeDomains.join(", ")}).`;
    lines.push(warn(messages.warnings.agentsMdUntouched(hint)));
  } else {
    lines.push(info(messages.commands.update.untouchedNote));
  }

  io.stdout(lines.join("\n"));
  return 0;
}
