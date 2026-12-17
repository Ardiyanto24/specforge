import { loadCatalog } from "../core/catalog.js";
import { DEFAULT_LANG, getMessages, parseLang, pickText, type Lang } from "../core/i18n.js";
import { resolvePackageRoot } from "../core/paths.js";
import {
  LEVELS,
  LevelSchema,
  MODULE_DOMAINS,
  ModuleDomainSchema,
  isLevelInRange,
  type Level,
  type ModuleDomain,
} from "../core/schema.js";
import {
  defaultIO,
  dim,
  error,
  heading,
  subheading,
  type CommandIO,
} from "../ui/format.js";

export interface ListCommandOptions {
  catalogDir?: string;
  discipline?: string;
  level?: string;
  domain?: string;
  presets?: boolean;
  lang?: string;
  json?: boolean;
  io?: CommandIO;
}

export function runList(options: ListCommandOptions = {}): number {
  const io = options.io ?? defaultIO;

  let lang: Lang;
  try {
    lang = parseLang(options.lang, DEFAULT_LANG);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  const messages = getMessages(lang);

  let filterDomain: ModuleDomain | undefined;
  if (options.domain !== undefined) {
    const parsed = ModuleDomainSchema.safeParse(options.domain);
    if (!parsed.success) {
      io.stderr(
        error(
          `Invalid domain "${options.domain}". Valid values: ${MODULE_DOMAINS.join(", ")}`,
        ),
      );
      return 1;
    }
    filterDomain = parsed.data;
  }

  let filterLevel: Level | undefined;
  if (options.level !== undefined) {
    const parsed = LevelSchema.safeParse(options.level.toUpperCase());
    if (!parsed.success) {
      io.stderr(error(`Invalid level "${options.level}". Valid values: ${LEVELS.join(", ")}`));
      return 1;
    }
    filterLevel = parsed.data;
  }

  const catalogDir =
    options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();

  let catalog;
  try {
    catalog = loadCatalog(catalogDir);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  if (options.discipline && !catalog.getDiscipline(options.discipline)) {
    io.stderr(error(messages.errors.unknownDiscipline(options.discipline)));
    return 1;
  }

  const disciplines = options.discipline
    ? catalog.disciplines.filter((d) => d.config.id === options.discipline)
    : [...catalog.disciplines];

  const presets = catalog.presets.filter((p) => {
    if (options.discipline && p.config.discipline !== options.discipline) return false;
    if (filterLevel && p.config.level !== filterLevel) return false;
    return true;
  });

  const modules = catalog.modules.filter((m) => {
    if (filterDomain && m.frontmatter.domain !== filterDomain) return false;
    if (
      options.discipline &&
      !m.frontmatter.disciplines.includes("shared") &&
      !m.frontmatter.disciplines.includes(options.discipline)
    ) {
      return false;
    }
    if (filterLevel && !isLevelInRange(filterLevel, m.frontmatter.min_level, m.frontmatter.max_level)) {
      return false;
    }
    return true;
  });

  const cherryPicks = disciplines.flatMap((d) =>
    (d.capabilities?.capabilities ?? [])
      .filter((cp) => !filterLevel || cp.allowed_base_levels.includes(filterLevel))
      .map((cp) => ({
        discipline: d.config.id,
        ...cp,
      })),
  );

  if (options.json) {
    const presetPayload = presets.map((p) => ({
      id: p.config.id,
      discipline: p.config.discipline,
      level: p.config.level,
      title: pickText(p.config.title, lang),
      description: pickText(p.config.description, lang),
      domains: p.config.domains,
    }));

    io.stdout(
      JSON.stringify(
        options.presets
          ? {
              catalogVersion: catalog.version,
              lang,
              presets: presetPayload,
            }
          : {
              catalogVersion: catalog.version,
              lang,
              disciplines: disciplines.map((d) => ({
                id: d.config.id,
                name: pickText(d.config.name, lang),
                description: pickText(d.config.description, lang),
                levels: LEVELS.map((lvl) => ({
                  level: lvl,
                  title: pickText(d.config.levels[lvl].title, lang),
                  summary: pickText(d.config.levels[lvl].summary, lang),
                  active_domains: d.config.levels[lvl].active_domains,
                  spec_files: d.config.levels[lvl].spec_files,
                })),
              })),
              cherryPicks: cherryPicks.map((cp) => ({
                id: cp.id,
                discipline: cp.discipline,
                title: pickText(cp.title, lang),
                from_level: cp.from_level,
                allowed_base_levels: cp.allowed_base_levels,
              })),
              presets: presetPayload,
              modules: modules.map((m) => ({
                ...m.frontmatter,
                targets: m.fragments.map((f) => f.target),
              })),
            },
        null,
        2,
      ),
    );
    return 0;
  }

  const lines: string[] = [];

  if (options.presets) {
    lines.push(heading(`${messages.commands.list.presetsHeader} (${presets.length})`));
    if (presets.length === 0) {
      lines.push(`  ${dim("(none)")}`);
    } else {
      for (const preset of presets) {
        lines.push(
          `  • ${subheading(preset.config.id)} [${preset.config.discipline}/${preset.config.level}] - ${pickText(preset.config.title, lang)}`,
        );
        lines.push(
          `    ${dim(pickText(preset.config.description, lang))} [${preset.config.domains.join(", ")}]`,
        );
      }
    }
    io.stdout(lines.join("\n"));
    return 0;
  }

  lines.push(heading(`${messages.commands.list.disciplinesHeader} (${disciplines.length})`));
  for (const disc of disciplines) {
    lines.push(`  • ${subheading(disc.config.id)} - ${pickText(disc.config.name, lang)}`);
    lines.push(`    ${dim(pickText(disc.config.description, lang))}`);
    const levelList = filterLevel ? [filterLevel] : [...LEVELS];
    for (const lvl of levelList) {
      const def = disc.config.levels[lvl];
      lines.push(`    ${lvl}: ${pickText(def.title, lang)} ${dim(`(${pickText(def.summary, lang)})`)}`);
    }
  }
  lines.push("");

  lines.push(heading(`${messages.commands.list.cherryPicksHeader} (${cherryPicks.length})`));
  if (cherryPicks.length === 0) {
    lines.push(`  ${dim("(none)")}`);
  } else {
    for (const cp of cherryPicks) {
      lines.push(
        `  • ${subheading(cp.id)} [${cp.discipline} ${cp.from_level} -> ${cp.allowed_base_levels.join(",")}] - ${pickText(cp.title, lang)}`,
      );
      lines.push(`    ${dim(pickText(cp.why_it_matters, lang))}`);
    }
  }
  lines.push("");

  lines.push(heading(`${messages.commands.list.presetsHeader} (${presets.length})`));
  if (presets.length === 0) {
    lines.push(`  ${dim("(none)")}`);
  } else {
    for (const preset of presets) {
      lines.push(
        `  • ${subheading(preset.config.id)} [${preset.config.discipline}/${preset.config.level}] - ${pickText(preset.config.title, lang)}`,
      );
      lines.push(
        `    ${dim(pickText(preset.config.description, lang))} [${preset.config.domains.join(", ")}]`,
      );
    }
  }
  lines.push("");

  lines.push(heading(`${messages.commands.list.modulesHeader} (${modules.length})`));
  const targetDomains: readonly ModuleDomain[] = filterDomain ? [filterDomain] : MODULE_DOMAINS;
  for (const domain of targetDomains) {
    const domainMods = modules.filter((m) => m.frontmatter.domain === domain);
    if (domainMods.length === 0) {
      continue;
    }
    lines.push(`\n${subheading(domain.toUpperCase())}`);
    const groups = Array.from(new Set(domainMods.map((m) => m.frontmatter.group)));
    for (const group of groups) {
      const groupMods = domainMods.filter((m) => m.frontmatter.group === group);
      lines.push(`  [${group}]`);
      for (const mod of groupMods) {
        const lvlRange =
          mod.frontmatter.max_level === "L4"
            ? `${mod.frontmatter.min_level}+`
            : `${mod.frontmatter.min_level}..${mod.frontmatter.max_level}`;
        lines.push(`    • ${mod.frontmatter.id} ${dim(`(${mod.frontmatter.title} | ${lvlRange})`)}`);
      }
    }
  }

  io.stdout(lines.join("\n"));
  return 0;
}
