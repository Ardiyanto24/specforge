import { DEFAULT_LANG, getMessages, parseLang, type Lang } from "../core/i18n.js";
import { resolvePackageRoot } from "../core/paths.js";
import { validateCatalog } from "../core/validator.js";
import {
  defaultIO,
  error,
  formatValidationIssues,
  heading,
  success,
  warn,
  type CommandIO,
} from "../ui/format.js";

export interface ValidateCommandOptions {
  catalogDir?: string;
  lang?: string;
  json?: boolean;
  io?: CommandIO;
}

export function runValidate(options: ValidateCommandOptions = {}): number {
  const io = options.io ?? defaultIO;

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
  const report = validateCatalog(catalogDir);

  if (options.json) {
    io.stdout(JSON.stringify(report, null, 2));
    return report.ok ? 0 : 1;
  }

  const lines: string[] = [
    heading(`${messages.cli.banner} validate`),
    `  Root: ${report.rootDir}`,
    `  Disciplines: ${report.disciplineCount} | Modules: ${report.moduleCount} | Presets: ${report.presetCount}`,
  ];

  if (report.warnings.length > 0) {
    lines.push("", warn(`${report.warnings.length} warning(s):`));
    lines.push(formatValidationIssues(report.warnings));
  }

  if (report.errors.length > 0) {
    lines.push("", error(messages.commands.validate.failed(report.errors.length)));
    lines.push(formatValidationIssues(report.errors));
    io.stderr(lines.join("\n"));
    return 1;
  }

  lines.push("", success(messages.commands.validate.passed(report.moduleCount, report.presetCount)));
  io.stdout(lines.join("\n"));
  return 0;
}
