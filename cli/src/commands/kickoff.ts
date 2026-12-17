import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { loadCatalog, type DisciplinesSelectionMap } from "../core/catalog.js";
import { generateMarkdownForm } from "../core/form.js";
import { normalizeOutDir, readProfile } from "../core/generators.js";
import { DEFAULT_LANG, getMessages, parseLang, type Lang } from "../core/i18n.js";
import { getWorkspacePaths, resolvePackageRoot } from "../core/paths.js";
import {
  DOMAINS,
  DomainSchema,
  LevelSchema,
  type Domain,
  type Level,
  type ProfileConfig,
} from "../core/schema.js";
import {
  collectCherryPickWarnings,
  deriveProfileDomains,
  generateSpecChecklist,
  getHighestProfileLevel,
} from "../core/spec-checklist.js";
import { normalizeSpecDir, writeSpecTemplates } from "../core/spec-templates.js";
import {
  defaultIO,
  error,
  heading,
  info,
  success,
  warn,
  type CommandIO,
} from "../ui/format.js";

export interface KickoffCommandOptions {
  projectRoot?: string;
  catalogDir?: string;
  profile?: string;
  discipline?: string;
  level?: string;
  mode?: string;
  exposure?: string;
  cherryPick?: string | string[];
  preset?: string;
  domains?: string;
  guideOut?: string;
  specDir?: string;
  lang?: string;
  checklistOnly?: boolean;
  noSpecTemplates?: boolean;
  force?: boolean;
  io?: CommandIO;
}

function parseListInput(value?: string | string[]): string[] {
  if (!value) {
    return [];
  }
  const arr = Array.isArray(value) ? value : [value];
  return Array.from(
    new Set(
      arr
        .flatMap((item) => item.split(","))
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    ),
  );
}

function parseDomainsCsv(raw?: string): { domains?: Domain[]; error?: string } {
  if (!raw || raw.trim().length === 0) {
    return {};
  }
  const items = parseListInput(raw);
  const parsedDomains: Domain[] = [];
  for (const item of items) {
    const res = DomainSchema.safeParse(item);
    if (!res.success) {
      return {
        error: `Invalid domain "${item}". Valid domains: ${DOMAINS.join(", ")}`,
      };
    }
    if (!parsedDomains.includes(res.data)) {
      parsedDomains.push(res.data);
    }
  }
  return { domains: parsedDomains };
}

export function runKickoff(options: KickoffCommandOptions = {}): number {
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

  const lang: Lang = explicitLang ?? loadedProfile?.lang ?? DEFAULT_LANG;
  const messages = getMessages(lang);

  const domainParse = parseDomainsCsv(options.domains);
  if (domainParse.error) {
    io.stderr(error(domainParse.error));
    return 1;
  }

  let disciplines: DisciplinesSelectionMap;
  let presetId: string | null = options.preset ?? null;
  let explicitDomains: Domain[] | undefined = domainParse.domains;

  if (options.preset) {
    const preset = catalog.getPreset(options.preset);
    if (!preset) {
      io.stderr(error(messages.errors.unknownPreset(options.preset)));
      return 1;
    }
    let presetLevel: Level = preset.config.level;
    if (options.level) {
      const parsedLevel = LevelSchema.safeParse(options.level.toUpperCase());
      if (!parsedLevel.success) {
        io.stderr(error(`Invalid level "${options.level}". Expected one of: L1, L2, L3, L4.`));
        return 1;
      }
      presetLevel = parsedLevel.data;
    }
    const extraCherryPicks = parseListInput(options.cherryPick);
    const mergedCherryPicks = Array.from(
      new Set([...preset.config.cherry_picks, ...extraCherryPicks]),
    );
    disciplines = {
      [preset.config.discipline]: {
        level: presetLevel,
        mode: options.mode ?? preset.config.mode,
        exposure: options.exposure ?? preset.config.exposure,
        cherry_picks: mergedCherryPicks,
      },
    };
    if (!explicitDomains) {
      explicitDomains = [...preset.config.domains];
    }
  } else if (options.discipline || options.level) {
    const discId = options.discipline ?? Object.keys(loadedProfile?.disciplines ?? {})[0] ?? "web";
    const loadedDisc = catalog.getDiscipline(discId);
    if (!loadedDisc) {
      io.stderr(error(messages.errors.unknownDiscipline(discId)));
      return 1;
    }

    const baseEntry = loadedProfile?.disciplines[discId];
    const rawLevel = options.level?.toUpperCase() ?? baseEntry?.level;
    if (!rawLevel) {
      io.stderr(error(messages.errors.missingProfile(workspace.profilePath)));
      return 1;
    }
    const parsedLevel = LevelSchema.safeParse(rawLevel);
    if (!parsedLevel.success) {
      io.stderr(error(`Invalid level "${rawLevel}". Expected one of: L1, L2, L3, L4.`));
      return 1;
    }
    const level: Level = parsedLevel.data;
    const cliCherryPicks = parseListInput(options.cherryPick);
    const cherryPicks =
      cliCherryPicks.length > 0 ? cliCherryPicks : [...(baseEntry?.cherry_picks ?? [])];

    disciplines = {
      ...(loadedProfile?.disciplines ?? {}),
      [discId]: {
        level,
        mode: options.mode ?? baseEntry?.mode ?? loadedDisc.config.levels[level].default_mode,
        exposure:
          options.exposure ??
          baseEntry?.exposure ??
          loadedDisc.config.levels[level].default_exposure,
        cherry_picks: cherryPicks,
      },
    };
  } else if (loadedProfile) {
    const cliCherryPicks = parseListInput(options.cherryPick);
    if (cliCherryPicks.length > 0) {
      const updated: Record<string, ProfileConfig["disciplines"][string]> = {};
      const entries = Object.entries(loadedProfile.disciplines);
      for (let i = 0; i < entries.length; i += 1) {
        const [id, entry] = entries[i]!;
        updated[id] =
          i === 0
            ? {
                ...entry,
                cherry_picks: Array.from(new Set([...entry.cherry_picks, ...cliCherryPicks])),
              }
            : entry;
      }
      disciplines = updated;
    } else {
      disciplines = loadedProfile.disciplines;
    }
  } else {
    io.stderr(error(messages.errors.missingProfile(workspace.profilePath)));
    return 1;
  }

  for (const [discId, entry] of Object.entries(disciplines)) {
    const loadedDisc = catalog.getDiscipline(discId);
    if (!loadedDisc) {
      io.stderr(error(messages.errors.unknownDiscipline(discId)));
      return 1;
    }
    for (const cpId of entry.cherry_picks ?? []) {
      const bundle = catalog.getCapabilityBundle(discId, cpId);
      if (!bundle) {
        io.stderr(error(`Unknown cherry-pick "${cpId}" for discipline "${discId}".`));
        return 1;
      }
      if (!bundle.allowed_base_levels.includes(entry.level)) {
        io.stderr(
          error(
            `Cherry-pick "${cpId}" (${bundle.from_level}) is only allowed on base level(s) ${bundle.allowed_base_levels.join(", ")}, not ${entry.level}.`,
          ),
        );
        return 1;
      }
    }
  }

  let outDir: string;
  let specDir: string;
  try {
    outDir = normalizeOutDir(options.guideOut ?? loadedProfile?.out_dir ?? "docs/guide");
    specDir = normalizeSpecDir(options.specDir ?? loadedProfile?.spec_dir ?? "docs/spec");
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  const activeDomains = deriveProfileDomains(catalog, disciplines, explicitDomains);
  const highestLevel = getHighestProfileLevel(disciplines);
  const primaryDiscipline = Object.keys(disciplines).sort((a, b) => a.localeCompare(b, "en"))[0] ?? "web";
  const allCherryPicks = Object.values(disciplines).flatMap((entry) => entry.cherry_picks ?? []);

  const effectiveProfile: ProfileConfig = {
    schema_version: 1,
    lang,
    project_name: loadedProfile?.project_name ?? basename(projectRoot),
    summary: loadedProfile?.summary ?? "",
    disciplines: Object.fromEntries(
      Object.entries(disciplines).map(([id, entry]) => [
        id,
        {
          level: entry.level,
          ...(entry.mode ? { mode: entry.mode } : {}),
          ...(entry.exposure ? { exposure: entry.exposure } : {}),
          cherry_picks: [...(entry.cherry_picks ?? [])],
        },
      ]),
    ),
    out_dir: outDir,
    spec_dir: specDir,
  };

  const includeForm = !options.checklistOnly;
  const includeSpecTemplates = !options.checklistOnly && !options.noSpecTemplates;
  const checklistPath = workspace.specChecklistPath;
  const formPath = workspace.playbookFormPath;

  let checklistContent: string;
  let formContent: string | null = null;
  try {
    checklistContent = generateSpecChecklist(catalog, {
      profile: effectiveProfile,
      domains: activeDomains,
      lang,
      specDir,
      outDir,
    });
    if (includeForm) {
      formContent = generateMarkdownForm(catalog, {
        profile: effectiveProfile,
        domains: activeDomains,
        presetId,
        lang,
        specDir,
        outDir,
      });
    }
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  const lines: string[] = [
    heading(`${messages.cli.banner} kickoff`),
    info(messages.commands.kickoff.summary(primaryDiscipline, highestLevel)),
  ];

  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);
  for (const w of warnings) {
    lines.push(warn(w.message));
  }

  mkdirSync(dirname(checklistPath), { recursive: true });
  if (existsSync(checklistPath) && !options.force) {
    lines.push(info(`${messages.common.skippedExisting}: ${checklistPath}`));
  } else {
    writeFileSync(checklistPath, checklistContent, "utf8");
    lines.push(success(`${messages.common.written}: ${checklistPath}`));
  }

  if (includeForm && formContent !== null) {
    if (existsSync(formPath) && !options.force) {
      lines.push(info(`${messages.common.skippedExisting}: ${formPath}`));
    } else {
      writeFileSync(formPath, formContent, "utf8");
      lines.push(success(`${messages.common.written}: ${formPath}`));
    }
  }

  if (includeSpecTemplates) {
    try {
      const specResult = writeSpecTemplates({
        projectRoot,
        catalog,
        discipline: primaryDiscipline,
        level: highestLevel,
        domains: activeDomains,
        cherryPicks: allCherryPicks,
        lang,
        specDir,
        outDir,
        projectName: effectiveProfile.project_name,
        force: Boolean(options.force),
      });

      if (specResult.created.length > 0) {
        lines.push(
          success(
            lang === "id"
              ? `Membuat ${specResult.created.length} file template SPEC di ${specDir}/`
              : `Created ${specResult.created.length} SPEC template file(s) in ${specDir}/`,
          ),
        );
      }
      if (specResult.overwritten.length > 0) {
        lines.push(
          warn(
            lang === "id"
              ? `Menimpa ${specResult.overwritten.length} file SPEC (--force)`
              : `Overwrote ${specResult.overwritten.length} SPEC file(s) (--force)`,
          ),
        );
      }
      if (specResult.skipped.length > 0) {
        lines.push(info(messages.warnings.specFilesPreserved(specResult.skipped.length)));
      }
      if (specResult.adrDirPath) {
        lines.push(info(`ADR directory ready: ${specResult.adrDirPath}`));
      }
    } catch (err) {
      io.stderr(error(err instanceof Error ? err.message : String(err)));
      return 1;
    }
  }

  lines.push("", info(`${messages.common.nextSteps}:`), `  ${messages.commands.kickoff.nextStepHint}`);
  io.stdout(lines.join("\n"));
  return 0;
}
