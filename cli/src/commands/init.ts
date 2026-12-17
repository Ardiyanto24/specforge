import { existsSync } from "node:fs";
import { basename, resolve } from "node:path";
import { loadCatalog, type DisciplinesSelectionMap } from "../core/catalog.js";
import { compileGuides } from "../core/compiler.js";
import { parseFormFile } from "../core/form.js";
import {
  normalizeOutDir,
  readProfile,
  writeAgentsMd,
  writeGeneratedGuides,
  writeManifest,
} from "../core/generators.js";
import { DEFAULT_LANG, getMessages, parseLang, type Lang } from "../core/i18n.js";
import { resolvePackageRoot } from "../core/paths.js";
import { resolveSelection } from "../core/resolver.js";
import {
  DOMAINS,
  DomainSchema,
  LevelSchema,
  type Domain,
  type ProfileConfig,
} from "../core/schema.js";
import { deriveProfileDomains } from "../core/spec-checklist.js";
import { normalizeSpecDir } from "../core/spec-templates.js";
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

export interface InitCommandOptions {
  projectRoot?: string;
  catalogDir?: string;
  config?: string;
  profile?: string;
  preset?: string;
  discipline?: string;
  level?: string;
  mode?: string;
  exposure?: string;
  cherryPick?: string | string[];
  domains?: string;
  modules?: string;
  out?: string;
  specDir?: string;
  lang?: string;
  yes?: boolean;
  dryRun?: boolean;
  forceAgents?: boolean;
  io?: CommandIO;
  prompts?: PromptAdapter;
}

export function parseCsv(value?: string | string[]): string[] {
  if (!value) {
    return [];
  }
  const list = Array.isArray(value) ? value : [value];
  return Array.from(
    new Set(
      list
        .flatMap((entry) => entry.split(","))
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    ),
  );
}

export function parseDomainsCsv(value: string): { domains?: Domain[]; error?: string } {
  const rawItems = parseCsv(value);
  if (rawItems.length === 0) {
    return { error: "At least one domain must be provided." };
  }

  const domains: Domain[] = [];
  for (const item of rawItems) {
    const parsed = DomainSchema.safeParse(item);
    if (!parsed.success) {
      return {
        error: `Invalid domain "${item}". Valid domains: ${DOMAINS.join(", ")}`,
      };
    }
    if (!domains.includes(parsed.data)) {
      domains.push(parsed.data);
    }
  }
  return { domains };
}

export async function runInit(options: InitCommandOptions = {}): Promise<number> {
  const io = options.io ?? defaultIO;
  const projectRoot = resolve(options.projectRoot ?? process.cwd());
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

  let catalog;
  try {
    catalog = loadCatalog(catalogDir);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  let loadedProfile: ProfileConfig | null = null;
  try {
    loadedProfile = readProfile(projectRoot, options.profile);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  if (options.profile && !loadedProfile) {
    const langForErr = explicitLang ?? DEFAULT_LANG;
    io.stderr(error(getMessages(langForErr).errors.missingProfile(resolve(projectRoot, options.profile))));
    return 1;
  }

  const nonInteractive = Boolean(
    options.config ||
      options.yes ||
      options.preset ||
      options.profile ||
      options.discipline ||
      options.level ||
      options.domains ||
      options.modules,
  );

  let lang: Lang = explicitLang ?? loadedProfile?.lang ?? DEFAULT_LANG;
  let disciplines: DisciplinesSelectionMap;
  let activeDomains: Domain[];
  let selectedModules: string[];
  let presetId: string | null = null;
  let outDir: string;
  let specDir: string;
  try {
    outDir = normalizeOutDir(options.out ?? loadedProfile?.out_dir ?? "docs/guide");
    specDir = normalizeSpecDir(options.specDir ?? loadedProfile?.spec_dir ?? "docs/spec");
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  if (options.config) {
    const configPath = resolve(projectRoot, options.config);
    if (!existsSync(configPath)) {
      io.stderr(error(getMessages(lang).errors.invalidForm(configPath, "File not found")));
      return 1;
    }

    let parsedForm;
    try {
      parsedForm = parseFormFile(configPath);
    } catch (err) {
      io.stderr(error(err instanceof Error ? err.message : String(err)));
      return 1;
    }

    lang = explicitLang ?? parsedForm.lang ?? loadedProfile?.lang ?? DEFAULT_LANG;
    if (!options.out && parsedForm.outDir) {
      outDir = normalizeOutDir(parsedForm.outDir);
    }
    if (!options.specDir && parsedForm.specDir) {
      specDir = normalizeSpecDir(parsedForm.specDir);
    }

    if (parsedForm.preset && parsedForm.modules.length === 0) {
      const preset = catalog.getPreset(parsedForm.preset);
      if (!preset) {
        io.stderr(error(getMessages(lang).errors.unknownPreset(parsedForm.preset)));
        return 1;
      }
      presetId = preset.config.id;
      disciplines = parsedForm.disciplines ??
        loadedProfile?.disciplines ?? {
          [preset.config.discipline]: {
            level: preset.config.level,
            mode: preset.config.mode,
            exposure: preset.config.exposure,
            cherry_picks: [...preset.config.cherry_picks],
          },
        };
      activeDomains =
        parsedForm.domains.length > 0 ? [...parsedForm.domains] : [...preset.config.domains];
      selectedModules = [...preset.config.modules];
    } else {
      activeDomains = [...parsedForm.domains];
      selectedModules = [...parsedForm.modules];

      if (parsedForm.preset) {
        const preset = catalog.getPreset(parsedForm.preset);
        if (preset) {
          if (activeDomains.length === 0) {
            activeDomains = [...preset.config.domains];
          }
          const sameDomains =
            preset.config.domains.length === activeDomains.length &&
            preset.config.domains.every((d) => activeDomains.includes(d));
          const sameMods =
            preset.config.modules.length === selectedModules.length &&
            preset.config.modules.every((m) => selectedModules.includes(m));
          presetId = sameDomains && sameMods ? preset.config.id : null;
        }
      }

      if (parsedForm.disciplines) {
        disciplines = parsedForm.disciplines;
      } else if (loadedProfile) {
        disciplines = loadedProfile.disciplines;
      } else if (parsedForm.preset && catalog.getPreset(parsedForm.preset)) {
        const preset = catalog.getPreset(parsedForm.preset)!;
        disciplines = {
          [preset.config.discipline]: {
            level: preset.config.level,
            mode: preset.config.mode,
            exposure: preset.config.exposure,
            cherry_picks: [...preset.config.cherry_picks],
          },
        };
      } else {
        const discId = options.discipline ?? "web";
        const parsedLvl = LevelSchema.safeParse((options.level ?? "L3").toUpperCase());
        if (!parsedLvl.success) {
          io.stderr(error(`Invalid level "${options.level}". Expected L1, L2, L3, or L4.`));
          return 1;
        }
        disciplines = {
          [discId]: {
            level: parsedLvl.data,
            mode: options.mode,
            exposure: options.exposure,
            cherry_picks: parseCsv(options.cherryPick),
          },
        };
      }
    }

    if (options.domains) {
      const parsed = parseDomainsCsv(options.domains);
      if (parsed.error || !parsed.domains) {
        io.stderr(error(parsed.error ?? "Invalid domains"));
        return 1;
      }
      activeDomains = parsed.domains;
    }
    if (options.modules) {
      selectedModules = Array.from(new Set([...selectedModules, ...parseCsv(options.modules)]));
      presetId = null;
    }
  } else if (nonInteractive) {
    if (options.preset) {
      const preset = catalog.getPreset(options.preset);
      if (!preset) {
        io.stderr(error(getMessages(lang).errors.unknownPreset(options.preset)));
        return 1;
      }
      presetId = preset.config.id;
      const extraCp = parseCsv(options.cherryPick);
      const lvl = options.level ? LevelSchema.safeParse(options.level.toUpperCase()) : null;
      if (lvl && !lvl.success) {
        io.stderr(error(`Invalid level "${options.level}". Expected L1, L2, L3, or L4.`));
        return 1;
      }
      disciplines = {
        [preset.config.discipline]: {
          level: lvl?.success ? lvl.data : preset.config.level,
          mode: options.mode ?? preset.config.mode,
          exposure: options.exposure ?? preset.config.exposure,
          cherry_picks: Array.from(new Set([...preset.config.cherry_picks, ...extraCp])),
        },
      };
      activeDomains = [...preset.config.domains];
      selectedModules = [...preset.config.modules];

      if (options.domains) {
        const parsed = parseDomainsCsv(options.domains);
        if (parsed.error || !parsed.domains) {
          io.stderr(error(parsed.error ?? "Invalid domains"));
          return 1;
        }
        activeDomains = parsed.domains;
      }
      if (options.modules) {
        selectedModules = Array.from(new Set([...selectedModules, ...parseCsv(options.modules)]));
      }
    } else if (loadedProfile || options.discipline || options.level || options.domains) {
      if (options.discipline || options.level) {
        const discId = options.discipline ?? Object.keys(loadedProfile?.disciplines ?? {})[0] ?? "web";
        const rawLevel = (options.level ?? loadedProfile?.disciplines[discId]?.level ?? "L2").toUpperCase();
        const parsedLvl = LevelSchema.safeParse(rawLevel);
        if (!parsedLvl.success) {
          io.stderr(error(`Invalid level "${rawLevel}". Expected L1, L2, L3, or L4.`));
          return 1;
        }
        const loadedDisc = catalog.getDiscipline(discId);
        const cliCp = parseCsv(options.cherryPick);
        disciplines = {
          ...(loadedProfile?.disciplines ?? {}),
          [discId]: {
            level: parsedLvl.data,
            mode:
              options.mode ??
              loadedProfile?.disciplines[discId]?.mode ??
              loadedDisc?.config.levels[parsedLvl.data].default_mode,
            exposure:
              options.exposure ??
              loadedProfile?.disciplines[discId]?.exposure ??
              loadedDisc?.config.levels[parsedLvl.data].default_exposure,
            cherry_picks:
              cliCp.length > 0 ? cliCp : [...(loadedProfile?.disciplines[discId]?.cherry_picks ?? [])],
          },
        };
      } else if (loadedProfile) {
        disciplines = loadedProfile.disciplines;
      } else {
        disciplines = {
          web: {
            level: "L3",
            mode: options.mode ?? "fullstack",
            exposure: options.exposure,
            cherry_picks: parseCsv(options.cherryPick),
          },
        };
      }

      if (options.domains) {
        const parsed = parseDomainsCsv(options.domains);
        if (parsed.error || !parsed.domains) {
          io.stderr(error(parsed.error ?? "Invalid domains"));
          return 1;
        }
        activeDomains = parsed.domains;
      } else {
        activeDomains = deriveProfileDomains(catalog, disciplines);
      }
      selectedModules = parseCsv(options.modules);
    } else {
      io.stderr(
        error(
          lang === "id"
            ? "init non-interaktif membutuhkan --config <file>, --preset <id>, --profile <file>, atau --discipline/--level/--domains."
            : "Non-interactive init requires --config <file>, --preset <id>, --profile <file>, or --discipline/--level/--domains.",
        ),
      );
      return 1;
    }
  } else {
    const wizardResult = await runWizard(catalog, {
      mode: "init",
      lang,
      initialSelection: loadedProfile
        ? {
            disciplines: loadedProfile.disciplines,
            outDir: loadedProfile.out_dir,
            specDir: loadedProfile.spec_dir,
          }
        : undefined,
      defaultOutDir: outDir,
      defaultSpecDir: specDir,
      prompts: options.prompts,
    });
    if (!wizardResult) {
      return 1;
    }
    disciplines = wizardResult.disciplines;
    activeDomains = wizardResult.domains;
    selectedModules = wizardResult.selected;
    presetId = wizardResult.preset;
    try {
      outDir = normalizeOutDir(wizardResult.outDir);
      specDir = normalizeSpecDir(wizardResult.specDir);
    } catch (err) {
      io.stderr(error(err instanceof Error ? err.message : String(err)));
      return 1;
    }
  }

  const messages = getMessages(lang);
  const resolved = resolveSelection(catalog, {
    disciplines,
    activeDomains,
    selectedModuleIds: selectedModules,
    lang,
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
    presetId,
    specDir,
    lang,
  });

  if (options.dryRun) {
    const coreSet = new Set(resolved.resolvedIds.filter((id) => id.endsWith("/_core")));
    const autoSet = new Set(resolved.autoIncluded.filter((id) => !coreSet.has(id)));
    const lines: string[] = [
      heading(`${messages.cli.banner} init --dry-run`),
      info(messages.commands.init.dryRunHeader),
    ];

    if (resolved.warnings.length > 0) {
      lines.push("", warn(`${messages.common.warning}:`), formatResolutionWarnings(resolved.warnings));
    }

    lines.push(
      "",
      success(
        `${resolved.activeDomains.length} active domain(s), ${resolved.resolvedIds.length} module(s) resolved (${resolved.selected.length} selected, ${resolved.autoIncluded.length} auto-included)`,
      ),
      info(`GUIDE: ${outDir}/ | SPEC: ${specDir}/ | Preset: ${presetId ?? "custom"} | Lang: ${lang}`),
      "",
      lang === "id" ? "File yang akan ditulis:" : "Files to write:",
      ...compiled.map((g) => `  - ${outDir}/${g.filename}`),
      "  - .playbook/manifest.json",
      `  - AGENTS.md (${options.forceAgents ? "overwrite" : "only if absent"})`,
      "",
      lang === "id" ? "Modul terkompilasi:" : "Resolved modules:",
      ...resolved.resolvedIds.map((id) => {
        const tag = coreSet.has(id) ? " [core]" : autoSet.has(id) ? " [auto]" : "";
        return `  - ${id}${tag}`;
      }),
      "",
      info(messages.common.dryRun),
    );
    io.stdout(lines.join("\n"));
    return 0;
  }

  const writeResult = writeGeneratedGuides(projectRoot, outDir, compiled);
  const manifestPath = writeManifest(projectRoot, {
    schemaVersion: 1,
    catalogVersion: catalog.version,
    lang,
    outDir,
    specDir,
    disciplines: resolved.disciplines,
    domains: resolved.activeDomains,
    preset: presetId,
    selected: resolved.selected,
    resolved: resolved.resolvedIds,
    generatedAt: new Date().toISOString(),
  });

  const agentsResult = writeAgentsMd(projectRoot, {
    projectName: loadedProfile?.project_name ?? basename(projectRoot),
    lang,
    outDir,
    specDir,
    disciplines: resolved.disciplines,
    domains: resolved.activeDomains,
    domainEffectiveLevels: resolved.domainEffectiveLevels,
    catalogVersion: catalog.version,
    force: Boolean(options.forceAgents),
  });

  const lines: string[] = [
    heading(`${messages.cli.banner} init`),
    success(
      `${messages.commands.init.compiled(compiled.length, outDir)} (${writeResult.written.length} written, ${writeResult.unchanged.length} unchanged)`,
    ),
    success(`${messages.common.written}: ${manifestPath}`),
  ];

  if (resolved.warnings.length > 0) {
    lines.push(formatResolutionWarnings(resolved.warnings));
  }

  if (agentsResult.status === "created") {
    lines.push(success(`${messages.common.written}: ${agentsResult.path}`));
  } else if (agentsResult.status === "overwritten") {
    lines.push(warn(`${messages.common.updated}: ${agentsResult.path} (--force-agents)`));
  } else {
    lines.push(info(messages.warnings.agentsMdUntouched("")));
  }

  io.stdout(lines.join("\n"));
  return 0;
}
