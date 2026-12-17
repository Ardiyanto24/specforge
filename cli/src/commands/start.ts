import { loadCatalog } from "../core/catalog.js";
import { writeDiscoveryGuide } from "../core/discovery-guide.js";
import { DEFAULT_LANG, getMessages, parseLang, type Lang } from "../core/i18n.js";
import { resolvePackageRoot } from "../core/paths.js";
import {
  defaultIO,
  error,
  heading,
  info,
  success,
  warn,
  type CommandIO,
} from "../ui/format.js";

export interface StartCommandOptions {
  projectRoot?: string;
  catalogDir?: string;
  lang?: string;
  force?: boolean;
  io?: CommandIO;
}

export function runStart(options: StartCommandOptions = {}): number {
  const io = options.io ?? defaultIO;
  const projectRoot = options.projectRoot ?? process.cwd();

  let lang: Lang;
  try {
    lang = parseLang(options.lang, DEFAULT_LANG);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  const messages = getMessages(lang);
  const catalogDir =
    options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();

  let catalog;
  try {
    catalog = loadCatalog(catalogDir);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  const result = writeDiscoveryGuide(projectRoot, catalog, {
    lang,
    force: Boolean(options.force),
  });

  if (result.status === "skipped") {
    io.stdout(
      [
        heading(`${messages.cli.banner} start`),
        warn(`${messages.common.skippedExisting}: ${result.path}`),
        info(
          lang === "id"
            ? "Gunakan --force jika ingin membuat ulang .playbook/DISCOVERY_GUIDE.md."
            : "Pass --force if you want to regenerate .playbook/DISCOVERY_GUIDE.md.",
        ),
        info(messages.commands.start.nextStepHint),
      ].join("\n"),
    );
    return 0;
  }

  io.stdout(
    [
      heading(`${messages.cli.banner} start`),
      success(messages.commands.start.created(result.path)),
      ...(result.status === "overwritten"
        ? [warn(lang === "id" ? "Menimpa file sebelumnya (--force)." : "Overwrote existing file (--force).")]
        : []),
      "",
      info(`${messages.common.nextSteps}:`),
      `  ${messages.commands.start.nextStepHint}`,
    ].join("\n"),
  );
  return 0;
}
