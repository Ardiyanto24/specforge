import { resolve } from "node:path";
import { loadCatalog } from "../core/catalog.js";
import { compileGuides } from "../core/compiler.js";
import {
  readManifest,
  readProfile,
  writeGeneratedGuides,
  writeManifest,
} from "../core/generators.js";
import { DEFAULT_LANG, getMessages, parseLang, type Lang } from "../core/i18n.js";
import { getWorkspacePaths, resolvePackageRoot } from "../core/paths.js";
import { resolveSelection } from "../core/resolver.js";
import {
  defaultIO,
  error,
  formatResolutionErrors,
  formatResolutionWarnings,
  heading,
  info,
  success,
  type CommandIO,
} from "../ui/format.js";

export interface UpdateCommandOptions {
  projectRoot?: string;
  catalogDir?: string;
  lang?: string;
  io?: CommandIO;
}

export function runUpdate(options: UpdateCommandOptions = {}): number {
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

  let profile = null;
  try {
    profile = readProfile(projectRoot);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  const lang: Lang = explicitLang ?? manifest.lang ?? profile?.lang ?? DEFAULT_LANG;
  const messages = getMessages(lang);

  let catalog;
  try {
    catalog = loadCatalog(catalogDir);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }

  const resolved = resolveSelection(catalog, {
    disciplines: manifest.disciplines,
    activeDomains: manifest.domains,
    selectedModuleIds: manifest.selected,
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
    presetId: manifest.preset,
    specDir: manifest.specDir,
    lang,
  });

  const writeResult = writeGeneratedGuides(projectRoot, manifest.outDir, compiled);
  const manifestPath = writeManifest(projectRoot, {
    ...manifest,
    catalogVersion: catalog.version,
    lang,
    domains: resolved.activeDomains,
    resolved: resolved.resolvedIds,
    generatedAt: new Date().toISOString(),
  });

  const lines: string[] = [
    heading(`${messages.cli.banner} update`),
    success(
      `${messages.commands.update.updated(compiled.length, manifest.outDir)} (${writeResult.written.length} updated, ${writeResult.unchanged.length} unchanged)`,
    ),
    success(`${messages.common.updated}: ${manifestPath} (v${catalog.version})`),
  ];

  if (resolved.warnings.length > 0) {
    lines.push(formatResolutionWarnings(resolved.warnings));
  }

  lines.push(info(messages.commands.update.untouchedNote));
  io.stdout(lines.join("\n"));
  return 0;
}
