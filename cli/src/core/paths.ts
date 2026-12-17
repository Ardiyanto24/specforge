import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PACKAGE_NAME = "specforge";
export const PLAYBOOK_DIR_NAME = ".playbook";

export function isSafeRelativeDir(rawDir: string): boolean {
  if (rawDir.includes("\0")) {
    return false;
  }
  const normalized = rawDir.replace(/\\/g, "/").trim();
  if (normalized.length === 0) {
    return false;
  }
  if (normalized.startsWith("/") || /^[a-zA-Z]:/.test(normalized)) {
    return false;
  }
  return !normalized.split("/").some((segment) => segment === "..");
}

export function normalizeContainedRelativeDir(
  rawDir: string | undefined,
  fallback: string,
  label: string = "directory",
): string {
  const value = (rawDir ?? fallback).trim();
  if (value.length === 0) {
    return fallback;
  }
  if (!isSafeRelativeDir(value)) {
    throw new Error(
      `Invalid ${label} "${rawDir}": must be a relative path inside the project root without ".." segments.`,
    );
  }
  const posix = value
    .replace(/\\/g, "/")
    .split("/")
    .filter((segment) => segment.length > 0 && segment !== ".")
    .join("/");
  return posix.length > 0 ? posix : fallback;
}

export function resolveContainedDir(
  projectRoot: string,
  rawDir: string | undefined,
  fallback: string,
  label: string = "directory",
): { relativeDir: string; absolutePath: string } {
  const relativeDir = normalizeContainedRelativeDir(rawDir, fallback, label);
  const resolvedRoot = resolve(projectRoot);
  const absolutePath = resolve(resolvedRoot, relativeDir);
  const rel = relative(resolvedRoot, absolutePath);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error(
      `Invalid ${label} "${rawDir}": resolved path escapes project root (${resolvedRoot}).`,
    );
  }
  return { relativeDir, absolutePath };
}

export interface PackagePaths {
  root: string;
  disciplinesDir: string;
  modulesDir: string;
  templatesDir: string;
  docsDir: string;
  packageJsonPath: string;
}

export interface WorkspacePaths {
  projectRoot: string;
  playbookDir: string;
  discoveryGuidePath: string;
  profilePath: string;
  specChecklistPath: string;
  playbookFormPath: string;
  manifestPath: string;
  agentsMdPath: string;
}

function isSpecforgeRoot(dir: string): boolean {
  const pkgPath = join(dir, "package.json");
  if (!existsSync(pkgPath)) {
    return false;
  }

  try {
    const parsed = JSON.parse(readFileSync(pkgPath, "utf8")) as { name?: unknown };
    return parsed.name === PACKAGE_NAME;
  } catch {
    return false;
  }
}

export function resolvePackageRoot(fromUrl: string = import.meta.url): string {
  let current = dirname(fileURLToPath(fromUrl));

  while (true) {
    if (isSpecforgeRoot(current)) {
      return current;
    }

    const parent = resolve(current, "..");
    if (parent === current) {
      throw new Error(`Could not locate ${PACKAGE_NAME} package root from ${fromUrl}`);
    }
    current = parent;
  }
}

export function getPackagePaths(rootDir: string = resolvePackageRoot()): PackagePaths {
  const root = resolve(rootDir);
  return {
    root,
    disciplinesDir: join(root, "disciplines"),
    modulesDir: join(root, "modules"),
    templatesDir: join(root, "templates"),
    docsDir: join(root, "docs"),
    packageJsonPath: join(root, "package.json"),
  };
}

export function getDisciplineDir(
  disciplineId: string,
  rootDir: string = resolvePackageRoot(),
): string {
  return join(getPackagePaths(rootDir).disciplinesDir, disciplineId);
}

export function getWorkspacePaths(projectRoot: string = process.cwd()): WorkspacePaths {
  const resolvedRoot = resolve(projectRoot);
  const playbookDir = join(resolvedRoot, PLAYBOOK_DIR_NAME);
  return {
    projectRoot: resolvedRoot,
    playbookDir,
    discoveryGuidePath: join(playbookDir, "DISCOVERY_GUIDE.md"),
    profilePath: join(playbookDir, "profile.yaml"),
    specChecklistPath: join(playbookDir, "SPEC_CHECKLIST.md"),
    playbookFormPath: join(playbookDir, "PLAYBOOK_FORM.md"),
    manifestPath: join(playbookDir, "manifest.json"),
    agentsMdPath: join(resolvedRoot, "AGENTS.md"),
  };
}

export function readPackageVersion(rootDir: string = resolvePackageRoot()): string {
  const { packageJsonPath } = getPackagePaths(rootDir);
  const parsed = JSON.parse(readFileSync(packageJsonPath, "utf8")) as { version?: unknown };
  if (typeof parsed.version !== "string" || parsed.version.length === 0) {
    throw new Error(`Missing version field in ${packageJsonPath}`);
  }
  return parsed.version;
}
