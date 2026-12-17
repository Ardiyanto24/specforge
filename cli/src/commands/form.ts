import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { loadCatalog, type DisciplinesSelectionMap } from "../core/catalog.js";
import { generateMarkdownForm, generateYamlForm } from "../core/form.js";
import { generateWebFormHtml } from "../core/web-form.js";
import { readProfile } from "../core/generators.js";
import { DEFAULT_LANG, getMessages, parseLang, type Lang } from "../core/i18n.js";
import { resolvePackageRoot } from "../core/paths.js";
import { LevelSchema, type ProfileConfig } from "../core/schema.js";
import {
  defaultIO,
  error,
  heading,
  info,
  success,
  type CommandIO,
} from "../ui/format.js";

export type FormFormat = "md" | "yaml" | "web";

export interface FormCommandOptions {
  format?: string;
  profile?: string;
  discipline?: string;
  level?: string;
  cherryPick?: string | string[];
  preset?: string;
  out?: string;
  guideOut?: string;
  specDir?: string;
  lang?: string;
  force?: boolean;
  catalogDir?: string;
  projectRoot?: string;
  io?: CommandIO;
}

const DEFAULT_FILENAMES: Readonly<Record<FormFormat, string>> = {
  md: "PLAYBOOK_FORM.md",
  yaml: "playbook.form.yaml",
  web: "PLAYBOOK_FORM.html",
};

function parseFormat(raw?: string): FormFormat | null {
  const normalized = (raw ?? "md").trim().toLowerCase();
  if (normalized === "md" || normalized === "markdown") return "md";
  if (normalized === "yaml" || normalized === "yml") return "yaml";
  if (normalized === "web" || normalized === "html") return "web";
  return null;
}

function parseListInput(value?: string | string[]): string[] {
  if (!value) return [];
  const arr = Array.isArray(value) ? value : [value];
  return Array.from(
    new Set(
      arr
        .flatMap((item) => item.split(","))
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
}

export function runForm(options: FormCommandOptions = {}): number {
  const io = options.io ?? defaultIO;
  const projectRoot = resolve(options.projectRoot ?? process.cwd());
  const format = parseFormat(options.format);

  let explicitLang: Lang | undefined;
  if (options.lang !== undefined) {
    try {
      explicitLang = parseLang(options.lang, DEFAULT_LANG);
    } catch (err) {
      io.stderr(error(err instanceof Error ? err.message : String(err)));
      return 1;
    }
  }

  if (!format) {
    io.stderr(error(`Unsupported form format "${options.format}". Expected one of: md, yaml, web.`));
    return 1;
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

  let profile: ProfileConfig | null = null;
  try {
    profile = readProfile(projectRoot, options.profile);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  const lang: Lang = explicitLang ?? profile?.lang ?? DEFAULT_LANG;
  const messages = getMessages(lang);

  if (options.profile && !profile) {
    io.stderr(error(messages.errors.missingProfile(resolve(projectRoot, options.profile))));
    return 1;
  }

  const cliCherryPicks = parseListInput(options.cherryPick);
  let disciplines: DisciplinesSelectionMap | undefined = profile?.disciplines;
  if (options.discipline || options.level || cliCherryPicks.length > 0) {
    const discId = options.discipline ?? Object.keys(profile?.disciplines ?? {})[0] ?? "web";
    const loadedDisc = catalog.getDiscipline(discId);
    if (!loadedDisc) {
      io.stderr(error(messages.errors.unknownDiscipline(discId)));
      return 1;
    }
    const baseEntry = profile?.disciplines[discId];
    const rawLevel = options.level?.toUpperCase() ?? baseEntry?.level ?? "L3";
    const parsedLevel = LevelSchema.safeParse(rawLevel);
    if (!parsedLevel.success) {
      io.stderr(error(`Invalid level "${rawLevel}". Expected one of: L1, L2, L3, L4.`));
      return 1;
    }
    const mergedCherryPicks =
      cliCherryPicks.length > 0
        ? Array.from(new Set([...(baseEntry?.cherry_picks ?? []), ...cliCherryPicks]))
        : [...(baseEntry?.cherry_picks ?? [])];
    disciplines = {
      ...(profile?.disciplines ?? {}),
      [discId]: {
        level: parsedLevel.data,
        mode: baseEntry?.mode ?? loadedDisc.config.levels[parsedLevel.data].default_mode,
        ...(baseEntry?.exposure ? { exposure: baseEntry.exposure } : {}),
        cherry_picks: mergedCherryPicks,
      },
    };
  }

  const targetRel = options.out?.trim() || DEFAULT_FILENAMES[format];
  const targetPath = resolve(projectRoot, targetRel);

  if (existsSync(targetPath) && !options.force) {
    io.stderr(
      error(
        lang === "id"
          ? `File ${targetRel} sudah ada. Gunakan --force untuk menimpa atau pilih path lain dengan --out.`
          : `File ${targetRel} already exists. Pass --force to overwrite or choose another path with --out.`,
      ),
    );
    return 1;
  }

  let content: string;
  try {
    const genOpts = {
      profile: profile ?? undefined,
      disciplines,
      presetId: options.preset ?? null,
      outDir: options.guideOut,
      specDir: options.specDir,
      lang,
    };
    content =
      format === "web"
        ? generateWebFormHtml(catalog, { defaultLang: lang })
        : format === "md"
          ? generateMarkdownForm(catalog, genOpts)
          : generateYamlForm(catalog, genOpts);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  mkdirSync(dirname(targetPath), { recursive: true });
  writeFileSync(targetPath, content, "utf8");

  io.stdout(
    [
      heading(`${messages.cli.banner} form`),
      success(messages.commands.form.created(targetPath)),
      info(
        format === "web"
          ? lang === "id"
            ? `Buka ${targetRel} langsung di browser untuk konfigurasi interaktif offline.`
            : `Open ${targetRel} directly in your browser for interactive offline configuration.`
          : lang === "id"
            ? `Pratinjau: specforge init --config ${targetRel} --lang ${lang} --dry-run`
            : `Preview: specforge init --config ${targetRel} --dry-run`,
      ),
    ].join("\n"),
  );
  return 0;
}
