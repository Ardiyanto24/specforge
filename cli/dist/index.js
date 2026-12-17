#!/usr/bin/env node

// cli/src/index.ts
import { realpathSync } from "fs";
import { fileURLToPath as fileURLToPath2 } from "url";
import { Command } from "commander";

// cli/src/commands/form.ts
import { existsSync as existsSync5, mkdirSync as mkdirSync3, writeFileSync as writeFileSync3 } from "fs";
import { dirname as dirname3, resolve as resolve5 } from "path";

// cli/src/core/catalog.ts
import { existsSync as existsSync2, readFileSync as readFileSync3, readdirSync } from "fs";
import { join as join2, resolve as resolve2 } from "path";
import yaml2 from "js-yaml";

// cli/src/core/parser.ts
import { readFileSync as readFileSync2 } from "fs";
import matter from "gray-matter";
import yaml from "js-yaml";

// cli/src/core/schema.ts
import { z } from "zod";

// cli/src/core/i18n.ts
var LANGS = ["en", "id"];
var DEFAULT_LANG = "en";
function isLang(value) {
  return value === "en" || value === "id";
}
function parseLang(value, fallback = DEFAULT_LANG) {
  if (value === void 0 || value === null || value.trim() === "") {
    return fallback;
  }
  const normalized = value.trim().toLowerCase();
  if (isLang(normalized)) {
    return normalized;
  }
  throw new Error(`Unsupported language "${value}". Expected one of: ${LANGS.join(", ")}.`);
}
function pickText(text2, lang) {
  return text2[lang];
}
var MESSAGES = {
  en: {
    cli: {
      description: "Unified multi-discipline playbook & CLI composer for AI coding agents (L1-L4 leveling + paired SPEC/GUIDE).",
      langOption: "Output and interaction language (en | id)",
      banner: "specforge"
    },
    common: {
      done: "Done",
      cancelled: "Operation cancelled.",
      dryRun: "Dry run (no files written)",
      skippedExisting: "Skipped existing",
      written: "Written",
      updated: "Updated",
      warning: "Warning",
      error: "Error",
      nextSteps: "Next steps",
      yes: "Yes",
      no: "No"
    },
    errors: {
      unknownLang: (value) => `Unsupported language "${value}". Use "en" or "id".`,
      invalidProfile: (path, detail) => `Invalid profile at ${path}: ${detail}`,
      missingProfile: (path) => `Profile file not found at ${path}. Run "specforge start" and complete discovery, or pass --discipline and --level.`,
      missingManifest: (path) => `Manifest file not found at ${path}. Run "specforge init" first.`,
      invalidForm: (path, detail) => `Invalid playbook form at ${path}: ${detail}`,
      resolutionFailed: "Module compatibility resolution failed:",
      validationFailed: (errorCount) => `Catalog validation failed with ${errorCount} error(s).`,
      unknownDiscipline: (id) => `Unknown discipline "${id}".`,
      unknownPreset: (id) => `Unknown preset "${id}".`
    },
    warnings: {
      cherryPickThreshold: (count, fromLevel, baseLevel) => `You selected ${count} cherry-pick capabilities from ${fromLevel} while on Base Level ${baseLevel}. Consider upgrading your Base Level to ${fromLevel} to avoid patchwork architecture.`,
      agentsMdUntouched: (hint) => `Existing AGENTS.md was preserved. ${hint} Pass --force-agents to regenerate it.`,
      specFilesPreserved: (count) => `Preserved ${count} existing file(s) under docs/spec/ without overwriting.`
    },
    commands: {
      start: {
        description: "Generate .playbook/DISCOVERY_GUIDE.md for Stage 1-2 project discovery.",
        created: (path) => `Discovery guide ready at ${path}`,
        nextStepHint: "Ask your AI agent to read .playbook/DISCOVERY_GUIDE.md, run the discovery interview, and write .playbook/profile.yaml. Then run: specforge kickoff"
      },
      kickoff: {
        description: "Generate profile-filtered .playbook/SPEC_CHECKLIST.md, .playbook/PLAYBOOK_FORM.md, and docs/spec/ templates.",
        summary: (discipline, level) => `Kickoff prepared for ${discipline} (${level}).`,
        nextStepHint: "Review docs/spec/ and check your choices in .playbook/PLAYBOOK_FORM.md, then run: specforge init --config .playbook/PLAYBOOK_FORM.md"
      },
      form: {
        description: "Generate a standalone Markdown or YAML playbook selection form.",
        created: (path) => `Selection form written to ${path}`
      },
      init: {
        description: "Compile docs/guide/*_GUIDE.md, root AGENTS.md, and .playbook/manifest.json.",
        compiled: (count, outDir) => `Compiled ${count} guide file(s) into ${outDir}.`,
        dryRunHeader: "Dry run preview of resolved modules and files:"
      },
      update: {
        description: "Recompile docs/guide/*_GUIDE.md from the latest catalog without modifying AGENTS.md or docs/spec/.",
        updated: (count, outDir) => `Recompiled ${count} guide file(s) in ${outDir}.`,
        untouchedNote: "AGENTS.md and docs/spec/ were left untouched."
      },
      reconfigure: {
        description: "Change selected modules, cherry-picks, language, or upgrade Base Level non-destructively.",
        levelUpgraded: (fromLevel, toLevel) => `Upgraded Base Level from ${fromLevel} to ${toLevel} (existing docs/spec/ files preserved).`,
        recompiled: (count, outDir) => `Recompiled ${count} guide file(s) in ${outDir}.`
      },
      list: {
        description: "List available disciplines, levels, cherry-picks, presets, or modules.",
        disciplinesHeader: "Disciplines",
        levelsHeader: "Binding Levels",
        cherryPicksHeader: "Cherry-Pick Capabilities",
        presetsHeader: "Presets",
        modulesHeader: "Modules"
      },
      validate: {
        description: "Validate all modules, discipline registries, cherry-picks, and presets.",
        passed: (moduleCount, presetCount) => `Catalog valid: ${moduleCount} modules and ${presetCount} presets verified with 0 errors.`,
        failed: (errorCount) => `Catalog validation failed with ${errorCount} error(s).`
      }
    },
    wizard: {
      selectDiscipline: "Select primary discipline",
      selectLevel: "Select project Base Level (L1-L4)",
      selectMode: "Select architecture mode",
      selectExposure: "Select user exposure profile",
      selectCherryPicks: "Select optional cherry-pick capabilities (if any)",
      selectDomains: "Select active domains to compile",
      selectGroupSingle: (groupTitle) => `Select ${groupTitle}`,
      selectGroupMulti: (groupTitle) => `Select ${groupTitle} (multi-select)`,
      outDirPrompt: "Output directory for compiled *_GUIDE.md files",
      specDirPrompt: "Directory for project SPEC documents",
      confirmProceed: "Proceed with writing files?",
      incompatibleSuffix: (reason) => `(incompatible: ${reason})`
    },
    guide: {
      compiledBanner: (domainLabel) => `AI INSTRUCTION GUIDE: ${domainLabel}`,
      generatedBy: (version) => `Generated by specforge v${version}`,
      profileLabel: "Profile",
      levelLabel: "Base Level",
      cherryPicksLabel: "Cherry-Picks",
      presetLabel: "Preset",
      activeModulesLabel: "Active Modules",
      pairedSpecLabel: "Paired SPEC",
      pairedSpecNone: "None (pure execution guide)",
      checklistHeading: "Validation Checklist",
      aiExecutionNote: "Follow every rule below during implementation. When a rule conflicts with project SPEC files, SPEC takes precedence over GUIDE."
    }
  },
  id: {
    cli: {
      description: "Playbook & CLI composer multi-disiplin terpadu untuk AI coding agent (leveling L1-L4 + pasangan SPEC/GUIDE).",
      langOption: "Bahasa output dan interaksi (en | id)",
      banner: "specforge"
    },
    common: {
      done: "Selesai",
      cancelled: "Proses dibatalkan.",
      dryRun: "Simulasi dry-run (tidak ada file yang ditulis)",
      skippedExisting: "Dilewati (sudah ada)",
      written: "Ditulis",
      updated: "Diperbarui",
      warning: "Peringatan",
      error: "Galat",
      nextSteps: "Langkah selanjutnya",
      yes: "Ya",
      no: "Tidak"
    },
    errors: {
      unknownLang: (value) => `Bahasa "${value}" tidak didukung. Gunakan "en" atau "id".`,
      invalidProfile: (path, detail) => `Profil tidak valid di ${path}: ${detail}`,
      missingProfile: (path) => `File profil tidak ditemukan di ${path}. Jalankan "specforge start" dan selesaikan discovery, atau berikan --discipline dan --level.`,
      missingManifest: (path) => `File manifest tidak ditemukan di ${path}. Jalankan "specforge init" terlebih dahulu.`,
      invalidForm: (path, detail) => `Form playbook tidak valid di ${path}: ${detail}`,
      resolutionFailed: "Resolusi kompatibilitas modul gagal:",
      validationFailed: (errorCount) => `Validasi katalog gagal dengan ${errorCount} galat.`,
      unknownDiscipline: (id) => `Disiplin "${id}" tidak dikenal.`,
      unknownPreset: (id) => `Preset "${id}" tidak dikenal.`
    },
    warnings: {
      cherryPickThreshold: (count, fromLevel, baseLevel) => `Anda memilih ${count} kemampuan cherry-pick dari ${fromLevel} saat berada di Base Level ${baseLevel}. Pertimbangkan naik ke Base Level ${fromLevel} agar arsitektur tidak tambal-sulam.`,
      agentsMdUntouched: (hint) => `AGENTS.md yang sudah ada tetap dipertahankan. ${hint} Gunakan --force-agents untuk membuatnya ulang.`,
      specFilesPreserved: (count) => `Mempertahankan ${count} file yang sudah ada di docs/spec/ tanpa menimpanya.`
    },
    commands: {
      start: {
        description: "Menurunkan .playbook/DISCOVERY_GUIDE.md untuk tahap discovery 1-2.",
        created: (path) => `Panduan discovery siap di ${path}`,
        nextStepHint: "Minta AI agent membaca .playbook/DISCOVERY_GUIDE.md, menjalankan wawancara discovery, lalu menulis .playbook/profile.yaml. Setelah itu jalankan: specforge kickoff"
      },
      kickoff: {
        description: "Menurunkan .playbook/SPEC_CHECKLIST.md, .playbook/PLAYBOOK_FORM.md, dan template docs/spec/ sesuai profil.",
        summary: (discipline, level) => `Kickoff disiapkan untuk ${discipline} (${level}).`,
        nextStepHint: "Lengkapi docs/spec/ dan centang pilihan pada .playbook/PLAYBOOK_FORM.md, lalu jalankan: specforge init --config .playbook/PLAYBOOK_FORM.md"
      },
      form: {
        description: "Membuat form pemilihan playbook mandiri dalam format Markdown atau YAML.",
        created: (path) => `Form pemilihan ditulis ke ${path}`
      },
      init: {
        description: "Mengompilasi docs/guide/*_GUIDE.md, AGENTS.md di root, dan .playbook/manifest.json.",
        compiled: (count, outDir) => `Berhasil mengompilasi ${count} file guide ke ${outDir}.`,
        dryRunHeader: "Pratinjau dry-run modul dan file yang akan ditulis:"
      },
      update: {
        description: "Mengompilasi ulang docs/guide/*_GUIDE.md dari katalog terbaru tanpa menyentuh AGENTS.md atau docs/spec/.",
        updated: (count, outDir) => `Berhasil memperbarui ${count} file guide di ${outDir}.`,
        untouchedNote: "AGENTS.md dan docs/spec/ tidak diubah."
      },
      reconfigure: {
        description: "Mengubah modul, cherry-pick, bahasa, atau menaikkan Base Level secara non-destruktif.",
        levelUpgraded: (fromLevel, toLevel) => `Base Level dinaikkan dari ${fromLevel} ke ${toLevel} (file docs/spec/ yang ada tetap aman).`,
        recompiled: (count, outDir) => `Berhasil mengompilasi ulang ${count} file guide di ${outDir}.`
      },
      list: {
        description: "Menampilkan daftar disiplin, level, cherry-pick, preset, atau modul.",
        disciplinesHeader: "Disiplin",
        levelsHeader: "Level Mengikat",
        cherryPicksHeader: "Kemampuan Cherry-Pick",
        presetsHeader: "Preset",
        modulesHeader: "Modul"
      },
      validate: {
        description: "Memvalidasi seluruh modul, registri disiplin, cherry-pick, dan preset.",
        passed: (moduleCount, presetCount) => `Katalog valid: ${moduleCount} modul dan ${presetCount} preset terverifikasi tanpa galat.`,
        failed: (errorCount) => `Validasi katalog gagal dengan ${errorCount} galat.`
      }
    },
    wizard: {
      selectDiscipline: "Pilih disiplin utama",
      selectLevel: "Pilih Base Level proyek (L1-L4)",
      selectMode: "Pilih mode arsitektur",
      selectExposure: "Pilih profil paparan pengguna",
      selectCherryPicks: "Pilih kemampuan cherry-pick opsional (jika perlu)",
      selectDomains: "Pilih domain aktif yang akan dikompilasi",
      selectGroupSingle: (groupTitle) => `Pilih ${groupTitle}`,
      selectGroupMulti: (groupTitle) => `Pilih ${groupTitle} (boleh lebih dari satu)`,
      outDirPrompt: "Direktori output untuk file *_GUIDE.md",
      specDirPrompt: "Direktori dokumen SPEC proyek",
      confirmProceed: "Lanjutkan menulis file?",
      incompatibleSuffix: (reason) => `(tidak kompatibel: ${reason})`
    },
    guide: {
      compiledBanner: (domainLabel) => `PANDUAN INSTRUKSI AI: ${domainLabel}`,
      generatedBy: (version) => `Dihasilkan oleh specforge v${version}`,
      profileLabel: "Profil",
      levelLabel: "Base Level",
      cherryPicksLabel: "Cherry-Pick",
      presetLabel: "Preset",
      activeModulesLabel: "Modul Aktif",
      pairedSpecLabel: "SPEC Pasangan",
      pairedSpecNone: "Tidak ada (murni panduan eksekusi)",
      checklistHeading: "Checklist Validasi",
      aiExecutionNote: "Patuhi setiap aturan di bawah selama implementasi. Jika ada konflik dengan dokumen SPEC proyek, SPEC selalu menang atas GUIDE."
    }
  }
};
function getMessages(lang = DEFAULT_LANG) {
  return MESSAGES[lang];
}

// cli/src/core/paths.ts
import { existsSync, readFileSync } from "fs";
import { dirname, isAbsolute, join, relative, resolve } from "path";
import { fileURLToPath } from "url";
var PACKAGE_NAME = "specforge";
var PLAYBOOK_DIR_NAME = ".playbook";
function isSafeRelativeDir(rawDir) {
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
function normalizeContainedRelativeDir(rawDir, fallback, label = "directory") {
  const value = (rawDir ?? fallback).trim();
  if (value.length === 0) {
    return fallback;
  }
  if (!isSafeRelativeDir(value)) {
    throw new Error(
      `Invalid ${label} "${rawDir}": must be a relative path inside the project root without ".." segments.`
    );
  }
  const posix = value.replace(/\\/g, "/").split("/").filter((segment) => segment.length > 0 && segment !== ".").join("/");
  return posix.length > 0 ? posix : fallback;
}
function resolveContainedDir(projectRoot, rawDir, fallback, label = "directory") {
  const relativeDir = normalizeContainedRelativeDir(rawDir, fallback, label);
  const resolvedRoot = resolve(projectRoot);
  const absolutePath = resolve(resolvedRoot, relativeDir);
  const rel = relative(resolvedRoot, absolutePath);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error(
      `Invalid ${label} "${rawDir}": resolved path escapes project root (${resolvedRoot}).`
    );
  }
  return { relativeDir, absolutePath };
}
function isSpecforgeRoot(dir) {
  const pkgPath = join(dir, "package.json");
  if (!existsSync(pkgPath)) {
    return false;
  }
  try {
    const parsed = JSON.parse(readFileSync(pkgPath, "utf8"));
    return parsed.name === PACKAGE_NAME;
  } catch {
    return false;
  }
}
function resolvePackageRoot(fromUrl = import.meta.url) {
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
function getPackagePaths(rootDir = resolvePackageRoot()) {
  const root = resolve(rootDir);
  return {
    root,
    disciplinesDir: join(root, "disciplines"),
    modulesDir: join(root, "modules"),
    templatesDir: join(root, "templates"),
    docsDir: join(root, "docs"),
    packageJsonPath: join(root, "package.json")
  };
}
function getDisciplineDir(disciplineId, rootDir = resolvePackageRoot()) {
  return join(getPackagePaths(rootDir).disciplinesDir, disciplineId);
}
function getWorkspacePaths(projectRoot = process.cwd()) {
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
    agentsMdPath: join(resolvedRoot, "AGENTS.md")
  };
}
function readPackageVersion(rootDir = resolvePackageRoot()) {
  const { packageJsonPath } = getPackagePaths(rootDir);
  const parsed = JSON.parse(readFileSync(packageJsonPath, "utf8"));
  if (typeof parsed.version !== "string" || parsed.version.length === 0) {
    throw new Error(`Missing version field in ${packageJsonPath}`);
  }
  return parsed.version;
}

// cli/src/core/schema.ts
var LEVELS = ["L1", "L2", "L3", "L4"];
var LevelSchema = z.enum(LEVELS);
var LEVEL_RANK = {
  L1: 1,
  L2: 2,
  L3: 3,
  L4: 4
};
function compareLevels(a, b) {
  return LEVEL_RANK[a] - LEVEL_RANK[b];
}
function isLevelInRange(level, minLevel, maxLevel2 = "L4") {
  const rank = LEVEL_RANK[level];
  return rank >= LEVEL_RANK[minLevel] && rank <= LEVEL_RANK[maxLevel2];
}
function maxLevel(a, b) {
  return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
}
var LangSchema = z.enum(LANGS);
var LocalizedTextSchema = z.object({
  en: z.string().min(1),
  id: z.string().min(1)
}).strict();
var LocalizedStringListSchema = z.object({
  en: z.array(z.string().min(1)).min(1),
  id: z.array(z.string().min(1)).min(1)
}).strict();
var DOMAINS = [
  "frontend",
  "backend",
  "database",
  "security",
  "observability",
  "git",
  "ops"
];
var DomainSchema = z.enum(DOMAINS);
var SPEC_DOMAINS = [
  "frontend",
  "backend",
  "database",
  "security",
  "observability",
  "ops"
];
var SpecDomainSchema = z.enum(SPEC_DOMAINS);
var STACKED_DOMAINS = ["security", "observability", "git", "ops"];
var StackedDomainSchema = z.enum(STACKED_DOMAINS);
var MODULE_DOMAINS = [...DOMAINS, "bridge"];
var ModuleDomainSchema = z.enum(MODULE_DOMAINS);
var PROJECT_BRIEF_FILENAME = "PROJECT_BRIEF.md";
var PROJECT_SPEC_FILENAME = "PROJECT_SPEC.md";
var FEATURE_SPEC_FILENAME = "FEATURE_SPEC.md";
var DOMAIN_GUIDE_FILES = {
  frontend: "FRONTEND_GUIDE.md",
  backend: "BACKEND_GUIDE.md",
  database: "DATABASE_GUIDE.md",
  security: "SECURITY_GUIDE.md",
  observability: "OBSERVABILITY_GUIDE.md",
  git: "GIT_GUIDE.md",
  ops: "OPS_GUIDE.md"
};
var DOMAIN_SPEC_FILES = {
  frontend: "FRONTEND_SPEC.md",
  backend: "BACKEND_SPEC.md",
  database: "DATABASE_SPEC.md",
  security: "SECURITY_SPEC.md",
  observability: "OBSERVABILITY_SPEC.md",
  ops: "OPS_SPEC.md"
};
var SPEC_DOMAIN_SET = new Set(SPEC_DOMAINS);
var STACKED_DOMAIN_SET = new Set(STACKED_DOMAINS);
function isSpecDomain(domain) {
  return SPEC_DOMAIN_SET.has(domain);
}
function isStackedDomain(domain) {
  return STACKED_DOMAIN_SET.has(domain);
}
function getGuideFilename(domain) {
  return DOMAIN_GUIDE_FILES[domain];
}
function getSpecFilename(domain) {
  return DOMAIN_SPEC_FILES[domain];
}
var ModuleIdSchema = z.string().min(1).regex(/^[a-z0-9][a-z0-9/_-]*$/, "Module ID must use lowercase letters, numbers, '/', '_', or '-'");
var TagOrIdSchema = z.string().min(1).regex(/^[a-z0-9][a-z0-9/:_-]*$/, "Reference must be a valid module ID or capability tag");
var SlugSchema = z.string().min(1).regex(/^[a-z0-9][a-z0-9_-]*$/, "Identifier must use lowercase letters, numbers, '_' or '-'");
var SafeRelativeDirSchema = z.string().min(1).refine(isSafeRelativeDir, {
  message: 'Directory path must be relative inside the project root without ".." segments'
});
var SafeFilenameSchema = z.string().min(1).regex(/^[A-Za-z0-9._-]+$/, "Filename must not contain path separators").refine((name) => name !== "." && name !== ".." && !name.includes(".."), {
  message: 'Filename must not contain ".."'
});
var UniqueDomainsSchema = z.array(DomainSchema).min(1).refine((items) => new Set(items).size === items.length, {
  message: "Domains must not contain duplicates"
});
var UniqueDisciplinesSchema = z.array(SlugSchema).min(1).refine((items) => new Set(items).size === items.length, {
  message: "Disciplines must not contain duplicates"
});
var ModuleFrontmatterSchema = z.object({
  id: ModuleIdSchema,
  domain: ModuleDomainSchema,
  group: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int().min(0),
  disciplines: UniqueDisciplinesSchema,
  min_level: LevelSchema.default("L1"),
  max_level: LevelSchema.default("L4"),
  discipline_delta: SlugSchema.optional(),
  provides: z.array(TagOrIdSchema).default([]),
  requires: z.array(TagOrIdSchema).default([]),
  conflicts: z.array(TagOrIdSchema).default([]),
  auto_include: z.array(ModuleIdSchema).default([])
}).strict().refine((data) => compareLevels(data.min_level, data.max_level) <= 0, {
  message: "min_level must be less than or equal to max_level",
  path: ["max_level"]
});
var DisciplineModeSchema = z.object({
  id: SlugSchema,
  label: LocalizedTextSchema,
  description: LocalizedTextSchema,
  min_level: LevelSchema.default("L1"),
  max_level: LevelSchema.default("L4"),
  domains: UniqueDomainsSchema.optional()
}).strict().refine((data) => compareLevels(data.min_level, data.max_level) <= 0, {
  message: "Mode min_level must be less than or equal to max_level",
  path: ["max_level"]
});
var DisciplineExposureSchema = z.object({
  id: SlugSchema,
  label: LocalizedTextSchema,
  description: LocalizedTextSchema,
  min_level: LevelSchema.default("L3")
}).strict();
var LevelDefinitionSchema = z.object({
  title: LocalizedTextSchema,
  summary: LocalizedTextSchema,
  included: LocalizedStringListSchema,
  hard_boundaries: LocalizedStringListSchema,
  active_domains: UniqueDomainsSchema,
  conditional_domains: z.array(DomainSchema).default([]),
  spec_files: z.array(SafeFilenameSchema).min(1),
  requires_adr_dir: z.boolean().default(false),
  default_mode: SlugSchema.optional(),
  default_exposure: SlugSchema.optional()
}).strict();
var DisciplineConfigSchema = z.object({
  id: SlugSchema,
  name: LocalizedTextSchema,
  description: LocalizedTextSchema,
  modes: z.array(DisciplineModeSchema).default([]),
  exposures: z.array(DisciplineExposureSchema).default([]),
  levels: z.object({
    L1: LevelDefinitionSchema,
    L2: LevelDefinitionSchema,
    L3: LevelDefinitionSchema,
    L4: LevelDefinitionSchema
  }).strict()
}).strict();
var CapabilityBundleSchema = z.object({
  id: SlugSchema,
  title: LocalizedTextSchema,
  description: LocalizedTextSchema,
  why_it_matters: LocalizedTextSchema,
  from_level: LevelSchema,
  allowed_base_levels: z.array(LevelSchema).min(1),
  unlock_domains: z.array(DomainSchema).default([]),
  unlock_spec_files: z.array(SafeFilenameSchema).default([]),
  unlock_modules: z.array(ModuleIdSchema).default([]),
  auto_select_modules: z.array(ModuleIdSchema).default([])
}).strict().refine(
  (data) => data.allowed_base_levels.every((base) => compareLevels(base, data.from_level) < 0),
  {
    message: "Every allowed_base_level must be strictly lower than from_level",
    path: ["allowed_base_levels"]
  }
);
var CapabilitiesConfigSchema = z.object({
  discipline: SlugSchema,
  guardrail: z.object({
    warning_threshold: z.number().int().min(1).default(3)
  }).strict().default({ warning_threshold: 3 }),
  capabilities: z.array(CapabilityBundleSchema).min(1).refine((items) => new Set(items.map((item) => item.id)).size === items.length, {
    message: "Capability IDs must be unique"
  })
}).strict();
var DisciplineProfileEntrySchema = z.object({
  level: LevelSchema,
  mode: SlugSchema.optional(),
  exposure: SlugSchema.optional(),
  cherry_picks: z.array(SlugSchema).default([])
}).strict();
var NonEmptyDisciplinesRecordSchema = z.record(SlugSchema, DisciplineProfileEntrySchema).refine((record) => Object.keys(record).length > 0, {
  message: "At least one discipline entry is required"
});
var ProfileConfigSchema = z.object({
  schema_version: z.literal(1),
  lang: LangSchema.default("en"),
  project_name: z.string().min(1),
  summary: z.string().default(""),
  disciplines: NonEmptyDisciplinesRecordSchema,
  out_dir: SafeRelativeDirSchema.default("docs/guide"),
  spec_dir: SafeRelativeDirSchema.default("docs/spec")
}).strict();
var PresetConfigSchema = z.object({
  id: SlugSchema,
  discipline: SlugSchema,
  level: LevelSchema,
  mode: SlugSchema.optional(),
  exposure: SlugSchema.optional(),
  cherry_picks: z.array(SlugSchema).default([]),
  title: LocalizedTextSchema,
  description: LocalizedTextSchema,
  domains: UniqueDomainsSchema,
  modules: z.array(ModuleIdSchema).min(1)
}).strict();
var PlaybookManifestSchema = z.object({
  schemaVersion: z.literal(1),
  catalogVersion: z.string().min(1),
  lang: LangSchema.default("en"),
  outDir: SafeRelativeDirSchema.default("docs/guide"),
  specDir: SafeRelativeDirSchema.default("docs/spec"),
  disciplines: NonEmptyDisciplinesRecordSchema,
  domains: UniqueDomainsSchema,
  preset: SlugSchema.nullable().default(null),
  selected: z.array(ModuleIdSchema),
  resolved: z.array(ModuleIdSchema).min(1),
  generatedAt: z.string().min(1).optional()
}).strict();

// cli/src/core/parser.ts
var TARGET_DIRECTIVE_RE = /^<!--\s*target:\s*([^\s>]+)\s*-->$/;
var CHECKLIST_DIRECTIVE_RE = /^<!--\s*checklist\s*-->$/;
var CHECKLIST_ITEM_RE = /^[-*]\s+(?:\[[ xX]\]\s+)?(.+)$/;
var LEVEL_OPEN_CANDIDATE_RE = /^<!--\s*level\b(.*)-->$/i;
var LEVEL_CLOSE_CANDIDATE_RE = /^<!--\s*\/level\b(.*)-->$/i;
var LEVEL_OPEN_VALID_RE = /^<!--\s*level:\s*(L[1-4])(\+|\.\.(L[1-4]))?\s*-->$/;
var LEVEL_CLOSE_VALID_RE = /^<!--\s*\/level\s*-->$/;
var FENCE_OPEN_RE = /^(`{3,}|~{3,})(.*)$/;
function updateFenceState(line, activeFence) {
  const trimmed = line.trimStart();
  const match = FENCE_OPEN_RE.exec(trimmed);
  if (!match) {
    return activeFence;
  }
  const marker = match[1];
  const rest = match[2] ?? "";
  const char = marker[0];
  if (activeFence === null) {
    if (char === "`" && rest.includes("`")) {
      return null;
    }
    return { char, length: marker.length };
  }
  if (char === activeFence.char && marker.length >= activeFence.length && rest.trim() === "") {
    return null;
  }
  return activeFence;
}
function parseLevelDirective(line, filePath, lineNumber) {
  const trimmed = line.trim();
  if (LEVEL_CLOSE_CANDIDATE_RE.test(trimmed)) {
    if (!LEVEL_CLOSE_VALID_RE.test(trimmed)) {
      throw new Error(
        `Invalid closing level directive at ${filePath}:${lineNumber}: "${trimmed}". Expected "<!-- /level -->".`
      );
    }
    return { kind: "close" };
  }
  if (LEVEL_OPEN_CANDIDATE_RE.test(trimmed)) {
    const match = LEVEL_OPEN_VALID_RE.exec(trimmed);
    if (!match) {
      throw new Error(
        `Invalid level directive at ${filePath}:${lineNumber}: "${trimmed}". Expected L1-L4, L1+-L4+, or L1..L4 range.`
      );
    }
    const start = LevelSchema.parse(match[1]);
    const suffix = match[2];
    const rangeEnd = match[3] ? LevelSchema.parse(match[3]) : void 0;
    if (suffix === "+") {
      return { kind: "open", range: { min: start, max: "L4" } };
    }
    if (rangeEnd !== void 0) {
      if (compareLevels(start, rangeEnd) > 0) {
        throw new Error(
          `Invalid level range at ${filePath}:${lineNumber}: "${trimmed}" (${start} must be <= ${rangeEnd}).`
        );
      }
      return { kind: "open", range: { min: start, max: rangeEnd } };
    }
    return { kind: "open", range: { min: start, max: start } };
  }
  return null;
}
function splitBodyAndChecklist(content, startLine, filePath, target) {
  const lines = content.split("\n");
  const bodyLines = [];
  const checklist = [];
  let activeFence = null;
  let inChecklist = false;
  let activeLevel = null;
  let hasBodyContent = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNumber = startLine + i;
    const trimmed = line.trim();
    if (!inChecklist) {
      const wasInFence = activeFence !== null;
      activeFence = updateFenceState(line, activeFence);
      if (!wasInFence && activeFence === null) {
        if (CHECKLIST_DIRECTIVE_RE.test(trimmed)) {
          if (activeLevel !== null) {
            throw new Error(
              `Unclosed <!-- level: ... --> directive opened at ${filePath}:${activeLevel.lineNumber} before <!-- checklist --> at line ${lineNumber}.`
            );
          }
          inChecklist = true;
          continue;
        }
        const levelDir2 = parseLevelDirective(trimmed, filePath, lineNumber);
        if (levelDir2) {
          if (levelDir2.kind === "open") {
            if (activeLevel !== null) {
              throw new Error(
                `Nested <!-- level: ... --> directive at ${filePath}:${lineNumber} (previous block opened at line ${activeLevel.lineNumber}).`
              );
            }
            activeLevel = { range: levelDir2.range, lineNumber };
          } else {
            if (activeLevel === null) {
              throw new Error(
                `Unexpected <!-- /level --> directive with no matching opening block at ${filePath}:${lineNumber}.`
              );
            }
            activeLevel = null;
          }
          bodyLines.push(line);
          continue;
        }
      }
      if (trimmed.length > 0) {
        hasBodyContent = true;
      }
      bodyLines.push(line);
      continue;
    }
    if (trimmed === "") {
      continue;
    }
    const levelDir = parseLevelDirective(trimmed, filePath, lineNumber);
    if (levelDir) {
      if (levelDir.kind === "open") {
        if (activeLevel !== null) {
          throw new Error(
            `Nested <!-- level: ... --> directive in checklist at ${filePath}:${lineNumber} (previous block opened at line ${activeLevel.lineNumber}).`
          );
        }
        activeLevel = { range: levelDir.range, lineNumber };
      } else {
        if (activeLevel === null) {
          throw new Error(
            `Unexpected <!-- /level --> directive in checklist at ${filePath}:${lineNumber}.`
          );
        }
        activeLevel = null;
      }
      continue;
    }
    const itemMatch = CHECKLIST_ITEM_RE.exec(trimmed);
    if (!itemMatch) {
      throw new Error(
        `Invalid checklist line at ${filePath}:${lineNumber} (target: ${target}): "${trimmed}"`
      );
    }
    checklist.push({
      text: itemMatch[1].trim(),
      levelRange: activeLevel ? { ...activeLevel.range } : null
    });
  }
  if (activeLevel !== null) {
    throw new Error(
      `Unclosed <!-- level: ... --> directive opened at ${filePath}:${activeLevel.lineNumber}.`
    );
  }
  const body = bodyLines.join("\n").trim();
  if (!hasBodyContent || body.length === 0) {
    throw new Error(`Empty content block in ${filePath} (target: ${target})`);
  }
  return { target, body, checklist };
}
function splitTargetSections(content, startLine, filePath) {
  const lines = content.split("\n");
  const sections = [];
  const seenTargets = /* @__PURE__ */ new Set();
  const preambleLines = [];
  let activeFence = null;
  let current = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNumber = startLine + i;
    const wasInFence = activeFence !== null;
    activeFence = updateFenceState(line, activeFence);
    const targetMatch = !wasInFence && activeFence === null ? TARGET_DIRECTIVE_RE.exec(line.trim()) : null;
    if (targetMatch) {
      const rawTarget = targetMatch[1];
      const parsedTarget = DomainSchema.safeParse(rawTarget);
      if (!parsedTarget.success) {
        throw new Error(`Unknown target domain "${rawTarget}" at ${filePath}:${lineNumber}`);
      }
      const target = parsedTarget.data;
      if (seenTargets.has(target)) {
        throw new Error(`Duplicate target block "${target}" at ${filePath}:${lineNumber}`);
      }
      seenTargets.add(target);
      current = { target, lines: [], startLine: lineNumber + 1 };
      sections.push(current);
      continue;
    }
    if (current) {
      current.lines.push(line);
    } else {
      preambleLines.push(line);
    }
  }
  if (sections.length > 0 && preambleLines.join("\n").trim().length > 0) {
    throw new Error(
      `Unexpected content before first <!-- target: ... --> block in ${filePath}`
    );
  }
  return sections.map((section) => ({
    target: section.target,
    raw: section.lines.join("\n"),
    startLine: section.startLine
  }));
}
function collapseBlankLinesOutsideFences(content) {
  const lines = content.split("\n");
  const output = [];
  let activeFence = null;
  let consecutiveBlank = 0;
  for (const line of lines) {
    activeFence = updateFenceState(line, activeFence);
    if (activeFence !== null) {
      consecutiveBlank = 0;
      output.push(line);
      continue;
    }
    if (line.trim() === "") {
      consecutiveBlank += 1;
      if (consecutiveBlank <= 1) {
        output.push("");
      }
    } else {
      consecutiveBlank = 0;
      output.push(line);
    }
  }
  return output.join("\n").trim();
}
function filterContentByLevel(content, level, filePath = "<inline>") {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const kept = [];
  let activeFence = null;
  let activeLevel = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNumber = i + 1;
    const wasInFence = activeFence !== null;
    activeFence = updateFenceState(line, activeFence);
    if (!wasInFence && activeFence === null) {
      const levelDir = parseLevelDirective(line.trim(), filePath, lineNumber);
      if (levelDir) {
        if (levelDir.kind === "open") {
          if (activeLevel !== null) {
            throw new Error(
              `Nested <!-- level: ... --> directive at ${filePath}:${lineNumber} (previous block opened at line ${activeLevel.lineNumber}).`
            );
          }
          activeLevel = { range: levelDir.range, lineNumber };
        } else {
          if (activeLevel === null) {
            throw new Error(
              `Unexpected <!-- /level --> directive with no matching opening block at ${filePath}:${lineNumber}.`
            );
          }
          activeLevel = null;
        }
        continue;
      }
    }
    if (activeLevel === null || isLevelInRange(level, activeLevel.range.min, activeLevel.range.max)) {
      kept.push(line);
    }
  }
  if (activeLevel !== null) {
    throw new Error(
      `Unclosed <!-- level: ... --> directive opened at ${filePath}:${activeLevel.lineNumber}.`
    );
  }
  return collapseBlankLinesOutsideFences(kept.join("\n"));
}
function filterFragmentByLevel(fragment, level, filePath = "<fragment>") {
  const body = filterContentByLevel(fragment.body, level, filePath);
  const checklist = fragment.checklist.filter(
    (item) => item.levelRange === null || isLevelInRange(level, item.levelRange.min, item.levelRange.max)
  ).map((item) => item.text);
  return {
    target: fragment.target,
    body,
    checklist
  };
}
var SAFE_MATTER_OPTIONS = {
  engines: {
    yaml: (input) => {
      const loaded = yaml.load(input);
      if (loaded === null || loaded === void 0) {
        return {};
      }
      if (typeof loaded !== "object" || Array.isArray(loaded)) {
        throw new Error("Frontmatter must be a YAML mapping");
      }
      return loaded;
    },
    javascript: () => {
      throw new Error("JavaScript frontmatter engine is disabled for security");
    },
    js: () => {
      throw new Error("JavaScript frontmatter engine is disabled for security");
    },
    coffee: () => {
      throw new Error("CoffeeScript frontmatter engine is disabled for security");
    }
  }
};
function parseModuleContent(rawContent, filePath) {
  const normalized = rawContent.replace(/\r\n/g, "\n");
  let parsedMatter;
  try {
    parsedMatter = matter(normalized, SAFE_MATTER_OPTIONS);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse YAML frontmatter in ${filePath}: ${message}`);
  }
  const frontmatterResult = ModuleFrontmatterSchema.safeParse(parsedMatter.data);
  if (!frontmatterResult.success) {
    const details = frontmatterResult.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ");
    throw new Error(`Invalid frontmatter in ${filePath}: ${details}`);
  }
  const frontmatter = frontmatterResult.data;
  const prefixLength = normalized.length - parsedMatter.content.length;
  const contentStartLine = prefixLength > 0 ? normalized.slice(0, prefixLength).split("\n").length : 1;
  const targetSections = splitTargetSections(parsedMatter.content, contentStartLine, filePath);
  if (targetSections.length === 0) {
    if (frontmatter.domain === "bridge") {
      throw new Error(
        `Bridge module ${filePath} must declare at least one <!-- target: ... --> block`
      );
    }
    return {
      filePath,
      frontmatter,
      fragments: [
        splitBodyAndChecklist(parsedMatter.content, contentStartLine, filePath, frontmatter.domain)
      ]
    };
  }
  return {
    filePath,
    frontmatter,
    fragments: targetSections.map(
      (section) => splitBodyAndChecklist(section.raw, section.startLine, filePath, section.target)
    )
  };
}
function parseModuleFile(filePath) {
  return parseModuleContent(readFileSync2(filePath, "utf8"), filePath);
}

// cli/src/core/catalog.ts
function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function collectFiles(dir, predicate) {
  if (!existsSync2(dir)) {
    return [];
  }
  const entries = readdirSync(dir, { withFileTypes: true }).sort(
    (a, b) => compareText(a.name, b.name)
  );
  const results = [];
  for (const entry of entries) {
    const fullPath = join2(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, predicate));
    } else if (entry.isFile() && predicate(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}
function readCatalogVersion(rootDir) {
  const pkgPath = join2(rootDir, "package.json");
  if (!existsSync2(pkgPath)) {
    return "0.0.0";
  }
  try {
    const parsed = JSON.parse(readFileSync3(pkgPath, "utf8"));
    return typeof parsed.version === "string" && parsed.version.length > 0 ? parsed.version : "0.0.0";
  } catch {
    return "0.0.0";
  }
}
function loadYamlFile(filePath, label) {
  try {
    return yaml2.load(readFileSync3(filePath, "utf8"));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse YAML ${label} ${filePath}: ${message}`);
  }
}
function formatZodIssues(issues) {
  return issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ");
}
function parseDisciplineFile(filePath, expectedDirName) {
  const raw = loadYamlFile(filePath, "discipline config");
  const result = DisciplineConfigSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid discipline config in ${filePath}: ${formatZodIssues(result.error.issues)}`);
  }
  if (result.data.id !== expectedDirName) {
    throw new Error(
      `Discipline ID "${result.data.id}" in ${filePath} does not match directory name "${expectedDirName}"`
    );
  }
  return result.data;
}
function parseCapabilitiesFile(filePath, expectedDiscipline) {
  const raw = loadYamlFile(filePath, "capabilities config");
  const result = CapabilitiesConfigSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid capabilities config in ${filePath}: ${formatZodIssues(result.error.issues)}`);
  }
  if (result.data.discipline !== expectedDiscipline) {
    throw new Error(
      `Capabilities discipline "${result.data.discipline}" in ${filePath} does not match "${expectedDiscipline}"`
    );
  }
  return result.data;
}
function parsePresetFile(filePath, expectedDiscipline) {
  const raw = loadYamlFile(filePath, "preset");
  const result = PresetConfigSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid preset in ${filePath}: ${formatZodIssues(result.error.issues)}`);
  }
  if (result.data.discipline !== expectedDiscipline) {
    throw new Error(
      `Preset "${result.data.id}" in ${filePath} declares discipline "${result.data.discipline}" inside "${expectedDiscipline}"`
    );
  }
  return { filePath, config: result.data };
}
function findYamlPath(dir, baseName) {
  const yamlPath = join2(dir, `${baseName}.yaml`);
  if (existsSync2(yamlPath)) {
    return yamlPath;
  }
  const ymlPath = join2(dir, `${baseName}.yml`);
  if (existsSync2(ymlPath)) {
    return ymlPath;
  }
  return null;
}
function isModuleApplicableToDisciplines(mod, activeDisciplineIds) {
  if (mod.frontmatter.disciplines.includes("shared")) {
    return true;
  }
  return mod.frontmatter.disciplines.some((id) => activeDisciplineIds.has(id));
}
function isInternalModule(mod) {
  return mod.frontmatter.group === "core" || mod.frontmatter.group === "discipline" || mod.frontmatter.discipline_delta !== void 0 || mod.frontmatter.id.endsWith("/_core");
}
function computeBaseLevelForModule(mod, disciplines) {
  const entries = Object.entries(disciplines);
  if (entries.length === 0) {
    return null;
  }
  const isShared = mod.frontmatter.disciplines.includes("shared");
  let highest = null;
  for (const [discId, entry] of entries) {
    if (!isShared && !mod.frontmatter.disciplines.includes(discId)) {
      continue;
    }
    highest = highest === null ? entry.level : maxLevel(highest, entry.level);
  }
  return highest;
}
function loadCatalog(rootDir) {
  const resolvedRoot = resolve2(rootDir);
  if (!existsSync2(resolvedRoot)) {
    throw new Error(`Catalog root does not exist: ${resolvedRoot}`);
  }
  const disciplinesRoot = join2(resolvedRoot, "disciplines");
  const disciplineMap = /* @__PURE__ */ new Map();
  const presetMap = /* @__PURE__ */ new Map();
  if (existsSync2(disciplinesRoot)) {
    const discEntries = readdirSync(disciplinesRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).sort((a, b) => compareText(a.name, b.name));
    for (const entry of discEntries) {
      const discDir = join2(disciplinesRoot, entry.name);
      const discFilePath = findYamlPath(discDir, "discipline");
      if (!discFilePath) {
        continue;
      }
      const config = parseDisciplineFile(discFilePath, entry.name);
      const existingDisc = disciplineMap.get(config.id);
      if (existingDisc) {
        throw new Error(
          `Duplicate discipline ID "${config.id}" found in:
  - ${existingDisc.filePath}
  - ${discFilePath}`
        );
      }
      const capFilePath = findYamlPath(discDir, "capabilities");
      const capabilities = capFilePath ? parseCapabilitiesFile(capFilePath, config.id) : null;
      const presetFiles = collectFiles(
        join2(discDir, "presets"),
        (name) => name.endsWith(".yaml") || name.endsWith(".yml")
      );
      const discPresets = [];
      for (const presetPath of presetFiles) {
        const preset = parsePresetFile(presetPath, config.id);
        const existingPreset = presetMap.get(preset.config.id);
        if (existingPreset) {
          throw new Error(
            `Duplicate preset ID "${preset.config.id}" found in:
  - ${existingPreset.filePath}
  - ${preset.filePath}`
          );
        }
        presetMap.set(preset.config.id, preset);
        discPresets.push(preset);
      }
      discPresets.sort((a, b) => compareText(a.config.id, b.config.id));
      disciplineMap.set(config.id, {
        dir: discDir,
        filePath: discFilePath,
        config,
        capabilitiesFilePath: capFilePath,
        capabilities,
        presets: discPresets,
        specTemplatesDir: join2(discDir, "templates", "spec")
      });
    }
  }
  const moduleFiles = collectFiles(join2(resolvedRoot, "modules"), (name) => name.endsWith(".md"));
  const moduleMap = /* @__PURE__ */ new Map();
  for (const filePath of moduleFiles) {
    const mod = parseModuleFile(filePath);
    const existing = moduleMap.get(mod.frontmatter.id);
    if (existing) {
      throw new Error(
        `Duplicate module ID "${mod.frontmatter.id}" found in:
  - ${existing.filePath}
  - ${mod.filePath}`
      );
    }
    moduleMap.set(mod.frontmatter.id, mod);
  }
  const disciplines = Array.from(disciplineMap.values()).sort(
    (a, b) => compareText(a.config.id, b.config.id)
  );
  const modules = Array.from(moduleMap.values()).sort((a, b) => {
    const domainCmp = compareText(a.frontmatter.domain, b.frontmatter.domain);
    if (domainCmp !== 0) return domainCmp;
    const orderCmp = a.frontmatter.order - b.frontmatter.order;
    if (orderCmp !== 0) return orderCmp;
    return compareText(a.frontmatter.id, b.frontmatter.id);
  });
  const presets = Array.from(presetMap.values()).sort(
    (a, b) => compareText(a.config.id, b.config.id)
  );
  const version = readCatalogVersion(resolvedRoot);
  function getCapabilityBundle(disciplineId, capabilityId) {
    const caps = disciplineMap.get(disciplineId)?.capabilities;
    return caps?.capabilities.find((bundle) => bundle.id === capabilityId);
  }
  function getModulesForProfile(selection) {
    const activeIds = new Set(Object.keys(selection));
    return modules.filter((mod) => isModuleApplicableToDisciplines(mod, activeIds));
  }
  function getVisibleModules(query) {
    const activeIds = new Set(Object.keys(query.disciplines));
    const unlockedDomainLevels = /* @__PURE__ */ new Map();
    const unlockedModuleLevels = /* @__PURE__ */ new Map();
    for (const [discId, entry] of Object.entries(query.disciplines)) {
      for (const cpId of entry.cherry_picks ?? []) {
        const bundle = getCapabilityBundle(discId, cpId);
        if (!bundle || !bundle.allowed_base_levels.includes(entry.level)) {
          continue;
        }
        for (const dom of bundle.unlock_domains) {
          const prev = unlockedDomainLevels.get(dom);
          unlockedDomainLevels.set(dom, prev ? maxLevel(prev, bundle.from_level) : bundle.from_level);
        }
        for (const modId of [...bundle.unlock_modules, ...bundle.auto_select_modules]) {
          const prev = unlockedModuleLevels.get(modId);
          unlockedModuleLevels.set(modId, prev ? maxLevel(prev, bundle.from_level) : bundle.from_level);
        }
      }
    }
    return modules.filter((mod) => {
      if (query.domain !== void 0 && mod.frontmatter.domain !== query.domain) {
        return false;
      }
      if (!query.includeInternal && isInternalModule(mod)) {
        return false;
      }
      if (!isModuleApplicableToDisciplines(mod, activeIds)) {
        return false;
      }
      const baseLevel = computeBaseLevelForModule(mod, query.disciplines);
      if (baseLevel === null) {
        return false;
      }
      let effective = baseLevel;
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
      return isLevelInRange(effective, mod.frontmatter.min_level, mod.frontmatter.max_level);
    });
  }
  return {
    rootDir: resolvedRoot,
    version,
    disciplines,
    modules,
    presets,
    getDiscipline(id) {
      return disciplineMap.get(id);
    },
    getCapabilities(disciplineId) {
      return disciplineMap.get(disciplineId)?.capabilities ?? void 0;
    },
    getCapabilityBundle,
    getCapabilitiesForLevel(disciplineId, baseLevel) {
      const caps = disciplineMap.get(disciplineId)?.capabilities;
      if (!caps) {
        return [];
      }
      return caps.capabilities.filter((bundle) => bundle.allowed_base_levels.includes(baseLevel));
    },
    getModule(id) {
      return moduleMap.get(id);
    },
    getModulesByDomain(domain) {
      return modules.filter((mod) => mod.frontmatter.domain === domain);
    },
    getGroupsForDomain(domain) {
      const groupMinOrder = /* @__PURE__ */ new Map();
      for (const mod of modules) {
        if (mod.frontmatter.domain !== domain) continue;
        const current = groupMinOrder.get(mod.frontmatter.group);
        if (current === void 0 || mod.frontmatter.order < current) {
          groupMinOrder.set(mod.frontmatter.group, mod.frontmatter.order);
        }
      }
      return Array.from(groupMinOrder.entries()).sort((a, b) => a[1] - b[1] || compareText(a[0], b[0])).map(([group]) => group);
    },
    getPreset(id) {
      return presetMap.get(id);
    },
    getPresetsByDiscipline(disciplineId) {
      return [...disciplineMap.get(disciplineId)?.presets ?? []];
    },
    getDisciplineDeltaModule(domain, disciplineId) {
      const conventionalId = `${domain}/discipline/${disciplineId}`;
      return modules.find(
        (mod) => mod.frontmatter.domain === domain && (mod.frontmatter.discipline_delta === disciplineId || mod.frontmatter.id === conventionalId)
      );
    },
    getModulesForProfile,
    getVisibleModules
  };
}

// cli/src/core/form.ts
import { readFileSync as readFileSync6 } from "fs";
import yaml4 from "js-yaml";
import { z as z2 } from "zod";

// cli/src/core/generators.ts
import { existsSync as existsSync4, mkdirSync as mkdirSync2, readFileSync as readFileSync5, writeFileSync as writeFileSync2 } from "fs";
import { basename as basename2, dirname as dirname2, join as join4, resolve as resolve4 } from "path";
import yaml3 from "js-yaml";

// cli/src/core/groups.ts
var DOMAIN_SECTION_ORDER = [
  "frontend",
  "backend",
  "bridge",
  "database",
  "security",
  "observability",
  "git",
  "ops"
];
var DOMAIN_META = {
  frontend: {
    id: "frontend",
    label: { en: "Frontend", id: "Frontend" },
    hint: { en: DOMAIN_GUIDE_FILES.frontend, id: DOMAIN_GUIDE_FILES.frontend },
    description: {
      en: "UI framework, rendering and caching strategy, app topology, styling, components, state, testing, deploy, and frontend add-ons.",
      id: "Framework UI, strategi rendering & caching, topologi aplikasi, styling, komponen, state, testing, deploy, dan add-ons frontend."
    },
    guideFile: DOMAIN_GUIDE_FILES.frontend,
    specFile: DOMAIN_SPEC_FILES.frontend
  },
  backend: {
    id: "backend",
    label: { en: "Backend", id: "Backend" },
    hint: { en: DOMAIN_GUIDE_FILES.backend, id: DOMAIN_GUIDE_FILES.backend },
    description: {
      en: "Language/framework, backend topology, internal code pattern, background jobs/queues, external integrations, and backend testing.",
      id: "Bahasa/framework, topologi backend, pola kode internal, background jobs/queue, integrasi eksternal, dan testing backend."
    },
    guideFile: DOMAIN_GUIDE_FILES.backend,
    specFile: DOMAIN_SPEC_FILES.backend
  },
  bridge: {
    id: "bridge",
    label: { en: "Cross-Domain Bridges", id: "Bridges Lintas-Domain" },
    hint: {
      en: "FE <-> BE, Security <-> Observability, DB <-> Ops contracts",
      id: "Kontrak FE <-> BE, Security <-> Observability, DB <-> Ops"
    },
    description: {
      en: "Shared cross-domain contracts: network access path, API protocol, realtime, auth transport, JSON/versioning/idempotency/upload conventions.",
      id: "Kontrak lintas-domain: jalur akses jaringan, protokol API, realtime, transport autentikasi, konvensi JSON/versioning/idempotency/upload."
    },
    guideFile: null,
    specFile: null
  },
  database: {
    id: "database",
    label: { en: "Database", id: "Database" },
    hint: { en: DOMAIN_GUIDE_FILES.database, id: DOMAIN_GUIDE_FILES.database },
    description: {
      en: "Database engine, data access layer, migration tool, role isolation, schema, tenancy, caching, replication topology, and backup/DR.",
      id: "Engine database, lapisan akses data, tool migrasi, isolasi role, skema, tenancy, caching, topologi replikasi, dan backup/DR."
    },
    guideFile: DOMAIN_GUIDE_FILES.database,
    specFile: DOMAIN_SPEC_FILES.database
  },
  security: {
    id: "security",
    label: { en: "Security", id: "Keamanan (Security)" },
    hint: { en: DOMAIN_GUIDE_FILES.security, id: DOMAIN_GUIDE_FILES.security },
    description: {
      en: "Exposure profile, authorization (RBAC/ABAC), PII/cryptography protection, anti-abuse defense, DevSecOps gates, and security audit trail.",
      id: "Profil paparan user, otorisasi (RBAC/ABAC), proteksi PII/kriptografi, pertahanan anti-abuse, DevSecOps gate, dan audit trail keamanan."
    },
    guideFile: DOMAIN_GUIDE_FILES.security,
    specFile: DOMAIN_SPEC_FILES.security
  },
  observability: {
    id: "observability",
    label: { en: "Observability", id: "Observability & Monitoring" },
    hint: { en: DOMAIN_GUIDE_FILES.observability, id: DOMAIN_GUIDE_FILES.observability },
    description: {
      en: "Telemetry stack, application/security/business/RUM signals, uptime probes, alerting escalation, and log retention.",
      id: "Stack telemetry, sinyal aplikasi/keamanan/bisnis/RUM, uptime probe, eskalasi alerting, dan retensi log."
    },
    guideFile: DOMAIN_GUIDE_FILES.observability,
    specFile: DOMAIN_SPEC_FILES.observability
  },
  git: {
    id: "git",
    label: { en: "Git & CI/CD", id: "Git & CI/CD" },
    hint: { en: DOMAIN_GUIDE_FILES.git, id: DOMAIN_GUIDE_FILES.git },
    description: {
      en: "Branching strategy, team workflow/CODEOWNERS, versioning tags, and release flow (pure execution guide, no SPEC file).",
      id: "Strategi branching, alur tim/CODEOWNERS, versioning tag, dan alur rilis (murni panduan eksekusi tanpa file SPEC)."
    },
    guideFile: DOMAIN_GUIDE_FILES.git,
    specFile: null
  },
  ops: {
    id: "ops",
    label: { en: "Infrastructure & Ops", id: "Infrastruktur & Ops" },
    hint: { en: DOMAIN_GUIDE_FILES.ops, id: DOMAIN_GUIDE_FILES.ops },
    description: {
      en: "Infrastructure topology and scaling, reverse proxy/LB, secrets management, deploy/rollback strategy, and object storage/CDN.",
      id: "Topologi infrastruktur & scaling, reverse proxy/LB, manajemen secret, strategi deploy/rollback, dan object storage/CDN."
    },
    guideFile: DOMAIN_GUIDE_FILES.ops,
    specFile: DOMAIN_SPEC_FILES.ops
  }
};
var GROUP_META = {
  "frontend/framework": {
    title: { en: "UI Framework", id: "Framework UI" },
    description: {
      en: "Primary frontend framework for rendering pages and components.",
      id: "Framework frontend utama untuk merender halaman dan komponen."
    },
    order: 10,
    multiple: false
  },
  "frontend/rendering": {
    title: { en: "Rendering & Caching Strategy", id: "Strategi Rendering & Caching" },
    description: {
      en: "How pages are built, rendered, and revalidated (SSG, CSR, SSR, ISR, or hybrid per route).",
      id: "Cara halaman dibangun, dirender, dan direvalidasi (SSG, CSR, SSR, ISR, atau hybrid per route)."
    },
    order: 20,
    multiple: false
  },
  "frontend/topology": {
    title: { en: "Frontend Topology", id: "Topologi Frontend" },
    description: {
      en: "Single application, multi-app monorepo, or micro-frontend architecture.",
      id: "Aplikasi tunggal, monorepo multi-app, atau arsitektur micro-frontend."
    },
    order: 30,
    multiple: false
  },
  "frontend/styling": {
    title: { en: "Styling System", id: "Sistem Styling" },
    description: {
      en: "CSS authoring approach across components and pages.",
      id: "Pendekatan penulisan CSS untuk komponen dan halaman."
    },
    order: 40,
    multiple: false
  },
  "frontend/components": {
    title: { en: "Component Layer", id: "Lapisan Komponen UI" },
    description: {
      en: "Owned headless primitives, enterprise UI kit, or shared multi-app design system.",
      id: "Komponen headless milik sendiri, enterprise UI kit, atau shared design system multi-app."
    },
    order: 50,
    multiple: false
  },
  "frontend/state": {
    title: { en: "State, Data Fetching & Forms", id: "State, Data Fetching & Form" },
    description: {
      en: "Server fetch, client query cache, form validation, and global UI store.",
      id: "Server fetch, cache query client, validasi form, dan global UI store."
    },
    order: 60,
    multiple: true
  },
  "frontend/testing": {
    title: { en: "Frontend Testing Discipline", id: "Level Testing Frontend" },
    description: {
      en: "Depth of unit, component, contract, and end-to-end browser verification.",
      id: "Kedalaman unit test, component test, kontrak, dan E2E browser."
    },
    order: 70,
    multiple: false
  },
  "frontend/deploy": {
    title: { en: "Frontend Deployment Target", id: "Target Deploy Frontend" },
    description: {
      en: "Where and how the frontend bundle or server runtime is deployed.",
      id: "Tempat dan cara bundle atau server runtime frontend di-deploy."
    },
    order: 80,
    multiple: false
  },
  "frontend/addons": {
    title: { en: "Frontend Add-ons", id: "Add-ons Frontend" },
    description: {
      en: "Locale/i18n, rich content sanitization, offline IndexedDB, SEO discovery, or data-heavy UI.",
      id: "Locale/i18n, sanitasi rich content, offline IndexedDB, SEO publik, atau UI padat data."
    },
    order: 90,
    multiple: true
  },
  "backend/framework": {
    title: { en: "Backend Language & Framework", id: "Bahasa & Framework Backend" },
    description: {
      en: "Primary server runtime and HTTP framework.",
      id: "Runtime server dan framework HTTP utama."
    },
    order: 10,
    multiple: false
  },
  "backend/topology": {
    title: { en: "Backend Topology", id: "Topologi Backend" },
    description: {
      en: "Layered monolith, modular monolith, microservices, or serverless functions.",
      id: "Monolith berlapis, modular monolith, microservices, atau serverless functions."
    },
    order: 20,
    multiple: false
  },
  "backend/pattern": {
    title: { en: "Internal Code Architecture", id: "Pola Kode Internal" },
    description: {
      en: "Code organization style inside backend modules.",
      id: "Gaya pengorganisasian kode di dalam modul backend."
    },
    order: 30,
    multiple: false
  },
  "backend/jobs": {
    title: { en: "Background Jobs, Queues & Messaging", id: "Background Jobs, Queue & Messaging" },
    description: {
      en: "Async job workers, scheduled cron with locks, or event brokers.",
      id: "Worker job asinkron, cron terjadwal dengan lock, atau message broker."
    },
    order: 40,
    multiple: true
  },
  "backend/addons": {
    title: { en: "External Integrations & Add-ons", id: "Integrasi Eksternal & Add-ons" },
    description: {
      en: "Payment webhooks, transactional notifications, outbound HTTP resilience, search, or async exports.",
      id: "Webhook pembayaran, notifikasi transaksional, ketahanan HTTP keluar, pencarian, atau ekspor asinkron."
    },
    order: 50,
    multiple: true
  },
  "backend/testing": {
    title: { en: "Backend Testing Discipline", id: "Level Testing Backend" },
    description: {
      en: "Unit, integration, contract, and security regression testing depth.",
      id: "Kedalaman unit test, integration test, kontrak, dan uji regresi keamanan."
    },
    order: 60,
    multiple: false
  },
  "bridge/access": {
    title: { en: "Network Access Path", id: "Jalur Akses Jaringan" },
    description: {
      en: "How the frontend communicates with backend or BaaS services.",
      id: "Cara frontend berkomunikasi dengan backend atau layanan BaaS."
    },
    order: 10,
    multiple: false
  },
  "bridge/protocol": {
    title: { en: "API Protocol", id: "Protokol API" },
    description: {
      en: "Contract style and transport protocol between client and server.",
      id: "Gaya kontrak dan protokol transport antara client dan server."
    },
    order: 20,
    multiple: false
  },
  "bridge/realtime": {
    title: { en: "Realtime Communication", id: "Komunikasi Realtime" },
    description: {
      en: "Polling, Server-Sent Events (SSE), WebSocket, or request-response only.",
      id: "Polling, Server-Sent Events (SSE), WebSocket, atau request-response standar."
    },
    order: 30,
    multiple: true
  },
  "bridge/auth": {
    title: { en: "Authentication & Session Transport", id: "Transport Autentikasi & Sesi" },
    description: {
      en: "Session cookies, JWT, managed OAuth/OIDC, M2M API keys, or enterprise SSO.",
      id: "Session cookie, JWT, managed OAuth/OIDC, API key M2M, atau enterprise SSO."
    },
    order: 40,
    multiple: true
  },
  "bridge/conventions": {
    title: { en: "Shared API Conventions", id: "Konvensi API Bersama" },
    description: {
      en: "JSON casing, URL versioning, idempotency keys, and file upload patterns.",
      id: "Format casing JSON, versioning URL, kunci idempotency, dan pola unggah file."
    },
    order: 50,
    multiple: true
  },
  "bridge/web": {
    title: { en: "Lightweight Web Persistence Bridges", id: "Bridge Persistensi Web Ringan" },
    description: {
      en: "Cherry-pick bridges for static sites needing lightweight form or lead storage.",
      id: "Bridge cherry-pick untuk situs statis yang butuh penyimpanan form atau leads ringan."
    },
    order: 60,
    multiple: true
  },
  "database/engine": {
    title: { en: "Database Engine", id: "Engine Database" },
    description: {
      en: "Primary transactional database engine and hosting model.",
      id: "Engine database transaksional utama dan model hosting-nya."
    },
    order: 10,
    multiple: false
  },
  "database/access": {
    title: { en: "Data Access Layer", id: "Lapisan Akses Data" },
    description: {
      en: "ORM, query builder, or type-safe SQL codegen matching the backend language.",
      id: "ORM, query builder, atau codegen SQL type-safe yang cocok dengan bahasa backend."
    },
    order: 20,
    multiple: false
  },
  "database/migration": {
    title: { en: "Schema Migration Tool", id: "Tool Migrasi Skema" },
    description: {
      en: "Versioned database migration runner and workflow.",
      id: "Runner dan alur migrasi database berversi."
    },
    order: 30,
    multiple: false
  },
  "database/isolation": {
    title: { en: "Access & Role Isolation", id: "Isolasi Akses & Role" },
    description: {
      en: "Single DB role, split service roles, or Row-Level Security (RLS).",
      id: "Single role DB, pemisahan role layanan, atau Row-Level Security (RLS)."
    },
    order: 40,
    multiple: false
  },
  "database/schema": {
    title: { en: "Schema Organization", id: "Organisasi Skema" },
    description: {
      en: "Single schema or domain-separated multi-schema layout.",
      id: "Satu skema tunggal atau pemisahan multi-skema per domain."
    },
    order: 50,
    multiple: false
  },
  "database/tenancy": {
    title: { en: "Tenancy Model", id: "Model Tenancy" },
    description: {
      en: "Single-tenant application or isolated multi-tenant SaaS data model.",
      id: "Aplikasi single-tenant atau model data SaaS multi-tenant terisolasi."
    },
    order: 60,
    multiple: false
  },
  "database/deletion": {
    title: { en: "Deletion Policy", id: "Kebijakan Penghapusan Data" },
    description: {
      en: "Soft delete with retention/unique-index rules or hard delete with audit archival.",
      id: "Soft delete dengan aturan retensi/indeks unik atau hard delete dengan arsip audit."
    },
    order: 70,
    multiple: false
  },
  "database/timestamp": {
    title: { en: "Timestamp Management", id: "Pengelolaan Timestamp" },
    description: {
      en: "Database trigger or application-managed updated_at handling.",
      id: "Pengelolaan updated_at lewat trigger database atau lapisan aplikasi."
    },
    order: 80,
    multiple: false
  },
  "database/performance": {
    title: { en: "Query Performance Discipline", id: "Disiplin Performa Query" },
    description: {
      en: "Standard query hygiene or strict EXPLAIN ANALYZE / hot-path budgets.",
      id: "Kebersihan query standar atau anggaran ketat EXPLAIN ANALYZE di jalur panas."
    },
    order: 90,
    multiple: false
  },
  "database/cache": {
    title: { en: "Caching Layer", id: "Lapisan Caching" },
    description: {
      en: "No cache, Redis/Valkey distributed cache, or bounded in-memory cache.",
      id: "Tanpa cache, cache terdistribusi Redis/Valkey, atau in-memory terbatas."
    },
    order: 100,
    multiple: false
  },
  "database/addons": {
    title: { en: "Database Add-ons", id: "Add-ons Database" },
    description: {
      en: "Connection pooler, append-only audit ledger, column encryption, zero-downtime migrations, pgvector, or partitioning.",
      id: "Connection pooler, audit ledger append-only, enkripsi kolom, migrasi zero-downtime, pgvector, atau partisi tabel."
    },
    order: 110,
    multiple: true
  },
  "database/replication": {
    title: { en: "Replication Topology", id: "Topologi Replikasi" },
    description: {
      en: "Single node, primary-replica read scaling, or active-active multi-primary.",
      id: "Single node, primary-replica untuk scaling baca, atau multi-primary active-active."
    },
    order: 120,
    multiple: false
  },
  "database/backup-dr": {
    title: { en: "Backup & Disaster Recovery", id: "Strategi Backup & Disaster Recovery" },
    description: {
      en: "Scheduled encrypted logical dumps, continuous WAL PITR, or managed cross-region DR.",
      id: "Dump logis terenkripsi terjadwal, PITR WAL berkelanjutan, atau DR lintas-region terkelola."
    },
    order: 130,
    multiple: false
  },
  "security/exposure": {
    title: { en: "User Exposure Profile", id: "Profil Paparan Pengguna" },
    description: {
      en: "Internal controlled users, public internet scale, or regulated high-risk systems.",
      id: "Pengguna internal terbatas, publik luas di internet, atau sistem teregulasi berisiko tinggi."
    },
    order: 10,
    multiple: false
  },
  "security/authorization": {
    title: { en: "Authorization Model", id: "Model Otorisasi" },
    description: {
      en: "Basic RBAC, granular permission RBAC, or tenant-isolated ABAC.",
      id: "RBAC dasar, RBAC granular berbasis izin, atau ABAC terisolasi per tenant."
    },
    order: 20,
    multiple: false
  },
  "security/data-protection": {
    title: { en: "Data Protection & PII Governance", id: "Proteksi Data & Tata Kelola PII" },
    description: {
      en: "Standard hygiene, governed PII lifecycle, or encrypted vault compliance.",
      id: "Kebersihan data standar, tata kelola PII, atau kepatuhan vault terenkripsi."
    },
    order: 30,
    multiple: false
  },
  "security/abuse-defense": {
    title: { en: "Anti-Abuse, Bot & Transaction Defense", id: "Pertahanan Anti-Abuse, Bot & Transaksi" },
    description: {
      en: "Rate limiting, bot/WAF protection, financial webhook hardening, and upload hardening.",
      id: "Rate limiting, proteksi bot/WAF, pengerasan webhook finansial, dan pengerasan unggah file."
    },
    order: 40,
    multiple: true
  },
  "security/devsecops": {
    title: { en: "Supply-Chain & CI Security Gates", id: "Supply-Chain & CI Security Gate" },
    description: {
      en: "Baseline dependency hygiene, automated CI SAST/secret gates, or strict SBOM/compliance gates.",
      id: "Kebersihan dependensi dasar, gate SAST/secret otomatis di CI, atau gate SBOM/kepatuhan ketat."
    },
    order: 50,
    multiple: false
  },
  "security/audit-trail": {
    title: { en: "Security Audit Trail", id: "Audit Trail Keamanan" },
    description: {
      en: "Auth/admin events, structured security audit logs, or tamper-evident immutable ledger.",
      id: "Event auth/admin, log audit keamanan terstruktur, atau ledger immutable anti-ubah."
    },
    order: 60,
    multiple: false
  },
  "observability/telemetry": {
    title: { en: "Telemetry Stack", id: "Stack Telemetry" },
    description: {
      en: "Structured logs + error tracking, metrics + dashboards, or full distributed OpenTelemetry.",
      id: "Log terstruktur + error tracking, metrik + dashboard, atau OpenTelemetry terdistribusi penuh."
    },
    order: 10,
    multiple: false
  },
  "observability/signals": {
    title: { en: "Monitored Signals", id: "Sinyal yang Dipantau" },
    description: {
      en: "App latency/health, security/abuse spikes, business transactions, and frontend RUM vitals.",
      id: "Kesehatan/latensi aplikasi, lonjakan keamanan/abuse, transaksi bisnis, dan RUM vitals frontend."
    },
    order: 20,
    multiple: true
  },
  "observability/uptime": {
    title: { en: "Uptime & Synthetic Probes", id: "Uptime & Synthetic Probe" },
    description: {
      en: "Basic health ping or multi-step synthetic user journey checks.",
      id: "Health ping dasar atau pengecekan alur pengguna sintetis multi-langkah."
    },
    order: 30,
    multiple: false
  },
  "observability/alerting": {
    title: { en: "Alerting & Escalation", id: "Alerting & Eskalasi" },
    description: {
      en: "Webhook alerts, tiered severity with runbooks, or SLO burn-rate on-call escalation.",
      id: "Alert webhook, severity bertingkat dengan runbook, atau eskalasi on-call SLO burn-rate."
    },
    order: 40,
    multiple: false
  },
  "observability/log-retention": {
    title: { en: "Log Storage & Retention", id: "Penyimpanan & Retensi Log" },
    description: {
      en: "Ephemeral rotating logs or centralized searchable storage with split security retention.",
      id: "Log rotasi lokal atau penyimpanan terpusat terindeks dengan retensi audit terpisah."
    },
    order: 50,
    multiple: false
  },
  "git/branching": {
    title: { en: "Branching Strategy", id: "Strategi Branching" },
    description: {
      en: "Trunk-based main workflow or main + staging promotion branches.",
      id: "Alur trunk-based di main atau promosi branch main + staging."
    },
    order: 10,
    multiple: false
  },
  "git/team": {
    title: { en: "Team Scale & Review Flow", id: "Skala Tim & Alur Review" },
    description: {
      en: "Solo/small team workflow or multi-role CODEOWNERS cross-review.",
      id: "Alur solo/tim kecil atau review lintas peran dengan CODEOWNERS."
    },
    order: 20,
    multiple: false
  },
  "git/versioning": {
    title: { en: "Versioning Strategy", id: "Strategi Versioning" },
    description: {
      en: "Single repo-wide semver tags or scoped per-package/app tags.",
      id: "Tag semver tunggal satu repo atau tag scoped per aplikasi/paket."
    },
    order: 30,
    multiple: false
  },
  "git/release": {
    title: { en: "Release Flow", id: "Alur Rilis" },
    description: {
      en: "Manual git tags, continuous deploy on merge, or scheduled release trains.",
      id: "Tag git manual, continuous deploy saat merge, atau release train terjadwal."
    },
    order: 40,
    multiple: false
  },
  "ops/topology": {
    title: { en: "Infrastructure & Scaling Topology", id: "Topologi Infrastruktur & Scaling" },
    description: {
      en: "Single VPS, separated multi-node, load-balanced multi-instance, managed PaaS, or Kubernetes.",
      id: "VPS tunggal, multi-node terpisah, multi-instance load-balanced, PaaS terkelola, atau Kubernetes."
    },
    order: 10,
    multiple: false
  },
  "ops/proxy": {
    title: { en: "Reverse Proxy / Load Balancer", id: "Reverse Proxy / Load Balancer" },
    description: {
      en: "TLS termination and ingress routing layer.",
      id: "Lapisan terminasi TLS dan routing ingress."
    },
    order: 20,
    multiple: false
  },
  "ops/secrets": {
    title: { en: "Secrets Management", id: "Manajemen Secret" },
    description: {
      en: "VPS environment files, platform-managed secrets, or centralized secret manager.",
      id: "File env di VPS, secret terkelola platform, atau secret manager terpusat."
    },
    order: 30,
    multiple: false
  },
  "ops/deploy-strategy": {
    title: { en: "Deploy & Rollback Strategy", id: "Strategi Deploy & Rollback" },
    description: {
      en: "Standard rolling update, zero-downtime blue-green, or canary with feature flags.",
      id: "Rolling update standar, blue-green zero-downtime, atau canary dengan feature flags."
    },
    order: 40,
    multiple: false
  },
  "ops/storage-cdn": {
    title: { en: "Object Storage & CDN", id: "Object Storage & CDN" },
    description: {
      en: "No external object store or S3-compatible object storage fronted by CDN.",
      id: "Tanpa object storage eksternal atau object storage kompatibel S3 dengan CDN."
    },
    order: 50,
    multiple: false
  }
};
function getGroupMeta(domain, group, lang = DEFAULT_LANG) {
  const key = `${domain}/${group}`;
  const found = GROUP_META[key];
  if (found) {
    return {
      title: pickText(found.title, lang),
      description: pickText(found.description, lang),
      order: found.order,
      multiple: found.multiple
    };
  }
  const title = group.split(/[-_]/).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
  return {
    title,
    description: lang === "id" ? `Pilihan untuk grup ${key}.` : `Options for ${key}.`,
    order: 999,
    multiple: group === "addons"
  };
}
function isMultiSelectGroup(domain, group) {
  return getGroupMeta(domain, group).multiple;
}
function sortGroupNames(domain, groups) {
  return [...groups].sort((a, b) => {
    const orderDiff = getGroupMeta(domain, a).order - getGroupMeta(domain, b).order;
    if (orderDiff !== 0) return orderDiff;
    return a.localeCompare(b, "en");
  });
}
function getDomainLabel(domain, lang = DEFAULT_LANG) {
  const meta = DOMAIN_META[domain];
  return {
    label: pickText(meta.label, lang),
    hint: pickText(meta.hint, lang),
    description: pickText(meta.description, lang)
  };
}
var CAPABILITY_LABELS = {
  "lang:go": { en: "Go backend runtime", id: "Runtime backend Go" },
  "lang:node": { en: "Node.js (TypeScript) backend runtime", id: "Runtime backend Node.js (TypeScript)" },
  "lang:python": { en: "Python backend runtime", id: "Runtime backend Python" },
  "lang:rust": { en: "Rust backend runtime", id: "Runtime backend Rust" },
  "fe:nextjs": { en: "Next.js frontend framework", id: "Framework frontend Next.js" },
  "fe:react-vite": { en: "React + Vite SPA framework", id: "Framework SPA React + Vite" },
  "fe:native-web": { en: "Native HTML/CSS/JS frontend", id: "Frontend Native HTML/CSS/JS" },
  "fe:astro": { en: "Astro frontend framework", id: "Framework frontend Astro" },
  "fe:ssr-capable": { en: "SSR-capable frontend framework (Next.js or Astro)", id: "Framework frontend berkapabilitas SSR (Next.js atau Astro)" },
  "db:postgres": { en: "PostgreSQL database engine", id: "Engine database PostgreSQL" },
  "db:sqlite": { en: "SQLite / LibSQL database engine", id: "Engine database SQLite / LibSQL" },
  "db:mysql": { en: "MySQL / MariaDB database engine", id: "Engine database MySQL / MariaDB" },
  "db:mongodb": { en: "MongoDB document database engine", id: "Engine database dokumen MongoDB" },
  "db:sql": { en: "Relational SQL database engine", id: "Engine database relasional SQL" },
  "cache:redis": { en: "Redis / Valkey distributed cache", id: "Cache terdistribusi Redis / Valkey" },
  "tenant:isolation": {
    en: "Tenant isolation mechanism (RLS, multi-role, or ABAC)",
    id: "Mekanisme isolasi tenant (RLS, multi-role, atau ABAC)"
  },
  "storage:s3-cdn": { en: "S3-compatible Object Storage & CDN", id: "Object Storage kompatibel S3 & CDN" },
  "infra:multi-instance": { en: "Multi-instance load-balanced topology", id: "Topologi multi-instance dengan Load Balancer" },
  "infra:serverless": { en: "Serverless compute runtime", id: "Runtime komputasi serverless" }
};
function formatRequirementLabel(ref, lang = DEFAULT_LANG) {
  const found = CAPABILITY_LABELS[ref];
  return found ? pickText(found, lang) : `\`${ref}\``;
}

// cli/src/core/spec-templates.ts
import { existsSync as existsSync3, mkdirSync, readFileSync as readFileSync4, writeFileSync } from "fs";
import { basename, isAbsolute as isAbsolute2, join as join3, relative as relative2, resolve as resolve3 } from "path";
var PROJECT_SPEC_L2_TEMPLATE = "PROJECT_SPEC_L2.md.tmpl";
function normalizeSpecDir(specDir) {
  return normalizeContainedRelativeDir(specDir, "docs/spec", "spec_dir");
}
function normalizeRelativeDir(dir, fallback, label) {
  return normalizeContainedRelativeDir(dir, fallback, label);
}
function renderTemplate(raw, replacements) {
  let rendered = raw.replace(/\r\n/g, "\n");
  for (const [token, value] of Object.entries(replacements)) {
    rendered = rendered.split(token).join(value);
  }
  return rendered.endsWith("\n") ? rendered : `${rendered}
`;
}
function resolveActiveSpecDomains(domains) {
  if (!domains || domains.length === 0) {
    return [...SPEC_DOMAINS];
  }
  const activeSet = new Set(domains);
  return SPEC_DOMAINS.filter((d) => activeSet.has(d) && isSpecDomain(d));
}
function resolveSpecTemplateFiles(input) {
  const { level, domains, cherryPicks = [], catalog, discipline = "web" } = input;
  const entries = [];
  const seenTargets = /* @__PURE__ */ new Set();
  const pushEntry = (templateName, targetName) => {
    if (seenTargets.has(targetName)) {
      return;
    }
    seenTargets.add(targetName);
    entries.push({ templateName, targetName });
  };
  if (level === "L1") {
    pushEntry(`${PROJECT_BRIEF_FILENAME}.tmpl`, PROJECT_BRIEF_FILENAME);
  } else if (level === "L2") {
    pushEntry(PROJECT_SPEC_L2_TEMPLATE, PROJECT_SPEC_FILENAME);
  } else {
    pushEntry(`${PROJECT_SPEC_FILENAME}.tmpl`, PROJECT_SPEC_FILENAME);
    pushEntry(`${FEATURE_SPEC_FILENAME}.tmpl`, FEATURE_SPEC_FILENAME);
    for (const domain of resolveActiveSpecDomains(domains)) {
      const filename = getSpecFilename(domain);
      pushEntry(`${filename}.tmpl`, filename);
    }
  }
  if (catalog && cherryPicks.length > 0) {
    for (const cpId of cherryPicks) {
      const bundle = catalog.getCapabilityBundle(discipline, cpId);
      if (!bundle) {
        continue;
      }
      for (const specFile of bundle.unlock_spec_files) {
        pushEntry(`${specFile}.tmpl`, specFile);
      }
    }
  }
  return entries;
}
function renderAdrReadme(projectName, lang) {
  if (lang === "id") {
    return [
      `# Architecture Decision Records (ADR) - ${projectName}`,
      "",
      "Direktori ini menyimpan Architecture Decision Records (ADR) wajib untuk proyek Level 4.",
      "",
      "## Konvensi Penamaan",
      "",
      "- Gunakan nomor berurutan: `ADR-001-<slug>.md`, `ADR-002-<slug>.md`, dst.",
      "- Siklus status: `Proposed` -> `Accepted` -> `Superseded by ADR-XXX` / `Deprecated`.",
      "- Jangan menghapus ADR lama; buat ADR baru yang menggantikannya agar konteks historis tetap terjaga.",
      ""
    ].join("\n");
  }
  return [
    `# Architecture Decision Records (ADR) - ${projectName}`,
    "",
    "This directory stores Architecture Decision Records (ADRs) required for Level 4 projects.",
    "",
    "## Naming Convention",
    "",
    "- Use sequential numbering: `ADR-001-<slug>.md`, `ADR-002-<slug>.md`, etc.",
    "- Lifecycle status: `Proposed` -> `Accepted` -> `Superseded by ADR-XXX` / `Deprecated`.",
    "- Never delete old ADRs; write a new ADR that supersedes the previous decision to preserve context.",
    ""
  ].join("\n");
}
function resolveTemplatesLangDir(options, lang) {
  if (options.templatesDir) {
    return join3(resolve3(options.templatesDir), lang);
  }
  const discipline = options.discipline ?? "web";
  const loadedDisc = options.catalog?.getDiscipline(discipline);
  if (loadedDisc) {
    return join3(loadedDisc.specTemplatesDir, lang);
  }
  return join3(getDisciplineDir(discipline), "templates", "spec", lang);
}
function writeSpecTemplates(options) {
  const resolvedRoot = resolve3(options.projectRoot);
  const lang = options.lang ?? DEFAULT_LANG;
  const discipline = options.discipline ?? "web";
  const { relativeDir: specDir, absolutePath: specDirPath } = resolveContainedDir(
    resolvedRoot,
    options.specDir,
    "docs/spec",
    "spec_dir"
  );
  const outDir = normalizeRelativeDir(options.outDir, "docs/guide", "out_dir");
  const projectName = options.projectName ?? basename(resolvedRoot);
  const templatesLangDir = resolveTemplatesLangDir(options, lang);
  const activeSpecDomains = resolveActiveSpecDomains(options.domains);
  const specIndexLinks = activeSpecDomains.map((domain) => {
    const specFile = getSpecFilename(domain);
    const guideFile = DOMAIN_META[domain].guideFile;
    const { label } = getDomainLabel(domain, lang);
    return `- [${specFile}](./${specFile}) <-> \`${outDir}/${guideFile}\` (${label})`;
  }).join("\n");
  const emptyIndexFallback = lang === "id" ? "- *(tidak ada domain SPEC aktif tambahan)*" : "- *(no additional domain SPEC files active)*";
  const replacements = {
    "{{PROJECT_NAME}}": projectName,
    "{{OUT_DIR}}": outDir,
    "{{SPEC_DIR}}": specDir,
    "{{LEVEL}}": options.level,
    "{{LANG}}": lang,
    "{{SPEC_INDEX_LINKS}}": specIndexLinks.length > 0 ? specIndexLinks : emptyIndexFallback
  };
  mkdirSync(specDirPath, { recursive: true });
  const filesToWrite = resolveSpecTemplateFiles({
    level: options.level,
    domains: options.domains,
    cherryPicks: options.cherryPicks,
    catalog: options.catalog,
    discipline
  });
  const created = [];
  const overwritten = [];
  const skipped = [];
  for (const item of filesToWrite) {
    const targetPath = resolve3(specDirPath, item.targetName);
    const relTarget = relative2(specDirPath, targetPath);
    if (relTarget.startsWith("..") || isAbsolute2(relTarget)) {
      throw new Error(`Invalid SPEC target filename "${item.targetName}"`);
    }
    const existed = existsSync3(targetPath);
    if (existed && !options.force) {
      skipped.push(targetPath);
      continue;
    }
    const templatePath = join3(templatesLangDir, item.templateName);
    if (!existsSync3(templatePath)) {
      throw new Error(`Missing SPEC template at ${templatePath}`);
    }
    const raw = readFileSync4(templatePath, "utf8");
    const content = renderTemplate(raw, replacements);
    writeFileSync(targetPath, content, "utf8");
    if (existed) {
      overwritten.push(targetPath);
    } else {
      created.push(targetPath);
    }
  }
  const requiresAdr = options.level === "L4" || options.catalog?.getDiscipline(discipline)?.config.levels[options.level].requires_adr_dir === true;
  let adrDirPath = null;
  if (requiresAdr) {
    adrDirPath = resolveContainedDir(
      resolvedRoot,
      options.adrDir,
      "docs/adr",
      "adr_dir"
    ).absolutePath;
    mkdirSync(adrDirPath, { recursive: true });
    const adrReadmePath = join3(adrDirPath, "README.md");
    const existed = existsSync3(adrReadmePath);
    if (existed && !options.force) {
      skipped.push(adrReadmePath);
    } else {
      writeFileSync(adrReadmePath, renderAdrReadme(projectName, lang), "utf8");
      if (existed) {
        overwritten.push(adrReadmePath);
      } else {
        created.push(adrReadmePath);
      }
    }
  }
  return { specDirPath, adrDirPath, created, overwritten, skipped };
}

// cli/src/core/generators.ts
function compareText2(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function formatZodIssues2(issues) {
  return issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ");
}
function normalizeOutDir(outDir) {
  return normalizeContainedRelativeDir(outDir, "docs/guide", "out_dir");
}
function writeGeneratedGuides(projectRoot, outDir, guides) {
  const { absolutePath: outDirPath } = resolveContainedDir(
    projectRoot,
    outDir,
    "docs/guide",
    "out_dir"
  );
  mkdirSync2(outDirPath, { recursive: true });
  const written = [];
  const unchanged = [];
  for (const guide of guides) {
    const filePath = join4(outDirPath, guide.filename);
    const normalizedContent = guide.content.replace(/\r\n/g, "\n");
    if (existsSync4(filePath)) {
      const existing = readFileSync5(filePath, "utf8").replace(/\r\n/g, "\n");
      if (existing === normalizedContent) {
        unchanged.push(filePath);
        continue;
      }
    }
    writeFileSync2(filePath, normalizedContent, "utf8");
    written.push(filePath);
  }
  return { outDirPath, written, unchanged };
}
function writeProfile(projectRoot, profile, customPath) {
  const parsed = ProfileConfigSchema.parse({
    ...profile,
    out_dir: normalizeOutDir(profile.out_dir),
    spec_dir: normalizeSpecDir(profile.spec_dir)
  });
  const targetPath = customPath ? resolve4(projectRoot, customPath) : getWorkspacePaths(projectRoot).profilePath;
  mkdirSync2(dirname2(targetPath), { recursive: true });
  const serialized = yaml3.dump(parsed, {
    lineWidth: 100,
    noRefs: true,
    sortKeys: false
  }).replace(/\r\n/g, "\n");
  const finalContent = serialized.endsWith("\n") ? serialized : `${serialized}
`;
  writeFileSync2(targetPath, finalContent, "utf8");
  return targetPath;
}
function readProfile(projectRoot, customPath) {
  const targetPath = customPath ? resolve4(projectRoot, customPath) : getWorkspacePaths(projectRoot).profilePath;
  if (!existsSync4(targetPath)) {
    return null;
  }
  let parsed;
  try {
    parsed = yaml3.load(readFileSync5(targetPath, "utf8"));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid YAML in ${targetPath}: ${message}`);
  }
  const result = ProfileConfigSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`Invalid profile schema in ${targetPath}: ${formatZodIssues2(result.error.issues)}`);
  }
  return result.data;
}
function writeManifest(projectRoot, manifest) {
  const activeSet = new Set(manifest.domains);
  const normalized = PlaybookManifestSchema.parse({
    ...manifest,
    outDir: normalizeOutDir(manifest.outDir),
    specDir: normalizeSpecDir(manifest.specDir),
    domains: DOMAINS.filter((d) => activeSet.has(d))
  });
  const { playbookDir, manifestPath } = getWorkspacePaths(projectRoot);
  mkdirSync2(playbookDir, { recursive: true });
  writeFileSync2(manifestPath, `${JSON.stringify(normalized, null, 2)}
`, "utf8");
  return manifestPath;
}
function readManifest(projectRoot) {
  const { manifestPath } = getWorkspacePaths(projectRoot);
  if (!existsSync4(manifestPath)) {
    return null;
  }
  let parsed;
  try {
    parsed = JSON.parse(readFileSync5(manifestPath, "utf8"));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid JSON in ${manifestPath}: ${message}`);
  }
  const result = PlaybookManifestSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `Invalid manifest schema in ${manifestPath}: ${formatZodIssues2(result.error.issues)}`
    );
  }
  return result.data;
}
function selectLanguageSection(template, lang) {
  const langBlockRe = /<!--\s*lang:\s*(en|id)\s*-->([\s\S]*?)<!--\s*\/lang\s*-->/g;
  const blocks = /* @__PURE__ */ new Map();
  let match;
  while ((match = langBlockRe.exec(template)) !== null) {
    blocks.set(match[1], match[2].trim());
  }
  if (blocks.size === 0) {
    return template;
  }
  const selected = blocks.get(lang) ?? blocks.get(DEFAULT_LANG);
  if (!selected) {
    throw new Error(`Template does not contain a section for language "${lang}"`);
  }
  return selected;
}
function getHighestLevel(disciplines) {
  let highest = "L1";
  for (const entry of Object.values(disciplines)) {
    highest = maxLevel(highest, entry.level);
  }
  return highest;
}
function formatProfileLine(disciplines) {
  return Object.entries(disciplines).sort(([a], [b]) => compareText2(a, b)).map(([discId, entry]) => {
    const parts = [`${discId} (${entry.level})`];
    if (entry.mode) {
      parts.push(`mode=${entry.mode}`);
    }
    if (entry.cherry_picks.length > 0) {
      parts.push(`cherry-picks=[${entry.cherry_picks.join(", ")}]`);
    }
    return parts.join(" ");
  }).join("; ");
}
function formatPrimarySpecLinks(level, specDir, lang) {
  if (level === "L1") {
    return lang === "id" ? `- **Brief Proyek:** [${PROJECT_BRIEF_FILENAME}](./${specDir}/${PROJECT_BRIEF_FILENAME})` : `- **Project Brief:** [${PROJECT_BRIEF_FILENAME}](./${specDir}/${PROJECT_BRIEF_FILENAME})`;
  }
  if (level === "L2") {
    return lang === "id" ? `- **Spec Proyek Terpadu:** [${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})` : `- **Unified Project Spec:** [${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})`;
  }
  const lines = lang === "id" ? [
    `- **Spec Induk Proyek:** [${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})`,
    `- **Spec Fitur & Alur:** [${FEATURE_SPEC_FILENAME}](./${specDir}/${FEATURE_SPEC_FILENAME})`
  ] : [
    `- **Master Project Spec:** [${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})`,
    `- **Feature & Flow Spec:** [${FEATURE_SPEC_FILENAME}](./${specDir}/${FEATURE_SPEC_FILENAME})`
  ];
  if (level === "L4") {
    lines.push(
      lang === "id" ? "- **Architecture Decision Records:** [`docs/adr/`](./docs/adr/)" : "- **Architecture Decision Records:** [`docs/adr/`](./docs/adr/)"
    );
  }
  return lines.join("\n");
}
function formatSpecCell(domain, effectiveLevel, specDir, lang) {
  if (!isSpecDomain(domain)) {
    return lang === "id" ? "*(tanpa SPEC: panduan eksekusi murni)*" : "*(no SPEC: pure execution guide)*";
  }
  if (effectiveLevel === "L1") {
    return `[${PROJECT_BRIEF_FILENAME}](./${specDir}/${PROJECT_BRIEF_FILENAME})`;
  }
  if (effectiveLevel === "L2") {
    return `[${PROJECT_SPEC_FILENAME}](./${specDir}/${PROJECT_SPEC_FILENAME})`;
  }
  const specFile = getSpecFilename(domain);
  return `[${specFile}](./${specDir}/${specFile})`;
}
function renderAgentsMd(options) {
  const lang = options.lang ?? DEFAULT_LANG;
  const templatePath = options.templatePath ?? join4(getPackagePaths().templatesDir, "AGENTS.md.tmpl");
  const rawTemplate = readFileSync5(templatePath, "utf8").replace(/\r\n/g, "\n");
  const template = selectLanguageSection(rawTemplate, lang);
  const normalizedOut = normalizeOutDir(options.outDir);
  const normalizedSpec = normalizeSpecDir(options.specDir);
  const activeSet = new Set(options.domains);
  const orderedDomains = DOMAINS.filter((d) => activeSet.has(d));
  const highestLevel = getHighestLevel(options.disciplines);
  const pairedTableRows = orderedDomains.map((domain) => {
    const { label } = getDomainLabel(domain, lang);
    const guideFile = getGuideFilename(domain);
    const guideCell = `[${guideFile}](./${normalizedOut}/${guideFile})`;
    const effectiveLevel = options.domainEffectiveLevels?.[domain] ?? highestLevel;
    const specCell = formatSpecCell(domain, effectiveLevel, normalizedSpec, lang);
    return `| **${label}** | ${specCell} | ${guideCell} |`;
  }).join("\n");
  const replacements = {
    "{{PROJECT_NAME}}": options.projectName ?? "specforge-project",
    "{{SPEC_DIR}}": normalizedSpec,
    "{{OUT_DIR}}": normalizedOut,
    "{{PROFILE_SUMMARY}}": formatProfileLine(options.disciplines),
    "{{PRIMARY_SPEC_LINKS}}": formatPrimarySpecLinks(highestLevel, normalizedSpec, lang),
    "{{PAIRED_TABLE_ROWS}}": pairedTableRows,
    "{{CATALOG_VERSION}}": options.catalogVersion
  };
  let rendered = template;
  for (const [token, value] of Object.entries(replacements)) {
    rendered = rendered.split(token).join(value);
  }
  return rendered.endsWith("\n") ? rendered : `${rendered}
`;
}
function writeAgentsMd(projectRoot, options) {
  const resolvedRoot = resolve4(projectRoot);
  const { agentsMdPath } = getWorkspacePaths(resolvedRoot);
  const existed = existsSync4(agentsMdPath);
  if (existed && !options.force) {
    return { path: agentsMdPath, status: "skipped" };
  }
  const content = renderAgentsMd({
    ...options,
    projectName: options.projectName ?? basename2(resolvedRoot)
  });
  writeFileSync2(agentsMdPath, content, "utf8");
  return {
    path: agentsMdPath,
    status: existed ? "overwritten" : "created"
  };
}

// cli/src/core/spec-checklist.ts
var DOMAIN_SPEC_QUESTIONS = {
  frontend: {
    en: [
      "Pages, routes, and core user journeys (public pages vs authenticated views, empty/loading/error states).",
      "Target devices, accessibility baseline, and SEO or social-sharing requirements for public pages.",
      "Design direction, styling approach, and whether any rich text, offline caching, or heavy data tables are needed."
    ],
    id: [
      "Daftar halaman, rute, dan alur utama pengguna (halaman publik vs area login, serta state kosong/loading/galat).",
      "Perangkat target, standar aksesibilitas dasar, dan kebutuhan SEO atau pratinjau tautan publik.",
      "Arah tampilan, pendekatan styling, serta kebutuhan khusus seperti rich text, cache offline, atau tabel padat data."
    ]
  },
  backend: {
    en: [
      "Core business entities, domain workflows, and state transitions (such as order, booking, or approval lifecycle).",
      "External integrations (payment gateways, email/SMS providers, webhooks) and failure/retry expectations.",
      "Background jobs, scheduled tasks, and throughput or response-time expectations for key endpoints."
    ],
    id: [
      "Entitas bisnis utama, alur kerja domain, dan transisi status (misalnya siklus order, booking, atau persetujuan).",
      "Integrasi pihak ketiga (payment gateway, provider email/SMS, webhook) beserta ekspektasi retry saat gagal.",
      "Pekerjaan latar belakang (background jobs), tugas terjadwal, dan target waktu respons endpoint utama."
    ]
  },
  bridge: {
    en: [
      "Network path between frontend and backend or BaaS (direct API, BFF, same-origin reverse proxy, or API gateway).",
      "API contract style, authentication/session transport, file upload pattern, and realtime update needs."
    ],
    id: [
      "Jalur komunikasi antara frontend dan backend atau BaaS (direct API, BFF, reverse proxy same-origin, atau API gateway).",
      "Gaya kontrak API, metode transport autentikasi/sesi, pola unggah file, dan kebutuhan pembaruan realtime."
    ]
  },
  database: {
    en: [
      "Primary tables or collections, key relationships, uniqueness constraints, and money/timestamp precision rules.",
      "Deletion policy (soft delete vs hard delete), data retention window, and whether multi-tenant isolation is required.",
      "Read/write traffic expectations, caching targets, and recovery goals (RPO/RTO backup expectations)."
    ],
    id: [
      "Tabel atau koleksi utama, relasi kunci, aturan keunikan data, serta ketelitian angka uang dan zona waktu.",
      "Kebijakan hapus data (soft delete vs hard delete), masa simpan data, dan kebutuhan isolasi multi-tenant.",
      "Perkiraan beban baca/tulis, kebutuhan cache, serta target pemulihan data (ekspektasi backup RPO/RTO)."
    ]
  },
  security: {
    en: [
      "Who can reach the application (internal team, general public, or regulated industry) and the top abuse risks.",
      "Roles, permission matrix, and sensitive data inventory (PII, payment metadata, secrets) with masking rules.",
      "Audit trail requirements and compliance constraints (such as UU PDP, GDPR, or financial auditability)."
    ],
    id: [
      "Siapa yang dapat mengakses aplikasi (tim internal, publik luas, atau industri teregulasi) dan risiko penyalahgunaan utamanya.",
      "Daftar peran, matriks hak akses, dan inventaris data sensitif (PII, data transaksi, secret) beserta aturan penyamaraan.",
      "Kebutuhan jejak audit (audit trail) dan tuntutan kepatuhan (misalnya UU PDP, GDPR, atau audit finansial)."
    ]
  },
  observability: {
    en: [
      "Critical user journeys and target SLOs or uptime expectations that deserve alerting.",
      "Key business and security signals to track (failed payments, login spikes, slow queries, error rates).",
      "Alert channels, severity tiers, on-call ownership, and log retention period."
    ],
    id: [
      "Alur pengguna paling kritis dan target SLO atau uptime yang wajib memicu peringatan.",
      "Sinyal bisnis dan keamanan utama yang dipantau (pembayaran gagal, lonjakan login gagal, query lambat, tingkat galat).",
      "Kanal notifikasi alert, tingkat keparahan, penanggung jawab insiden, dan masa simpan log."
    ]
  },
  git: {
    en: [
      "Team size, branching preference, pull-request review policy, and release cadence (no GIT_SPEC.md needed)."
    ],
    id: [
      "Ukuran tim, gaya branching, aturan review pull request, dan ritme rilis (tanpa file GIT_SPEC.md)."
    ]
  },
  ops: {
    en: [
      "Environments needed (dev, staging, production), hosting region, and monthly budget or team ops capacity.",
      "Deployment workflow, rollback expectations, secrets storage, and object storage/CDN needs for user assets."
    ],
    id: [
      "Daftar environment (dev, staging, produksi), wilayah server, serta anggaran bulanan dan kapasitas operasional tim.",
      "Alur deployment, rencana rollback saat rilis bermasalah, penyimpanan secret, serta kebutuhan object storage/CDN."
    ]
  }
};
function deriveProfileDomains(catalog, disciplines, explicitDomains) {
  const domainSet = /* @__PURE__ */ new Set();
  if (explicitDomains && explicitDomains.length > 0) {
    for (const domain of explicitDomains) {
      domainSet.add(domain);
    }
  } else {
    for (const [discId, entry] of Object.entries(disciplines)) {
      const loadedDisc = catalog.getDiscipline(discId);
      if (!loadedDisc) {
        continue;
      }
      const levelDef = loadedDisc.config.levels[entry.level];
      const matchedMode = entry.mode ? loadedDisc.config.modes.find((mode) => mode.id === entry.mode) : void 0;
      for (const domain of levelDef.active_domains) {
        domainSet.add(domain);
      }
      if (matchedMode?.domains && matchedMode.domains.length > 0) {
        for (const domain of matchedMode.domains) {
          domainSet.add(domain);
        }
      } else {
        for (const domain of levelDef.conditional_domains) {
          domainSet.add(domain);
        }
      }
    }
  }
  for (const [discId, entry] of Object.entries(disciplines)) {
    for (const cpId of entry.cherry_picks ?? []) {
      const bundle = catalog.getCapabilityBundle(discId, cpId);
      if (!bundle || !bundle.allowed_base_levels.includes(entry.level)) {
        continue;
      }
      for (const domain of bundle.unlock_domains) {
        domainSet.add(domain);
      }
    }
  }
  if (domainSet.size === 0) {
    return [...DOMAINS];
  }
  return DOMAINS.filter((domain) => domainSet.has(domain));
}
function collectCherryPickWarnings(catalog, disciplines, lang) {
  const messages = getMessages(lang);
  const warnings = [];
  for (const [discId, entry] of Object.entries(disciplines)) {
    const loadedDisc = catalog.getDiscipline(discId);
    const threshold = loadedDisc?.capabilities?.guardrail.warning_threshold ?? 3;
    const byFromLevel = /* @__PURE__ */ new Map();
    for (const cpId of entry.cherry_picks ?? []) {
      const bundle = catalog.getCapabilityBundle(discId, cpId);
      if (!bundle || !bundle.allowed_base_levels.includes(entry.level)) {
        continue;
      }
      byFromLevel.set(bundle.from_level, (byFromLevel.get(bundle.from_level) ?? 0) + 1);
    }
    for (const [fromLevel, count] of byFromLevel.entries()) {
      if (count >= threshold) {
        warnings.push({
          discipline: discId,
          baseLevel: entry.level,
          fromLevel,
          count,
          message: messages.warnings.cherryPickThreshold(count, fromLevel, entry.level)
        });
      }
    }
  }
  return warnings;
}
function getHighestProfileLevel(disciplines) {
  let highest = "L1";
  for (const entry of Object.values(disciplines)) {
    highest = maxLevel(highest, entry.level);
  }
  return highest;
}
function getDefaultDisciplines(catalog) {
  if (catalog.disciplines.length === 0) {
    return { web: { level: "L3", mode: "fullstack", cherry_picks: [] } };
  }
  const map = {};
  for (const disc of catalog.disciplines) {
    map[disc.config.id] = {
      level: "L3",
      mode: disc.config.levels.L3.default_mode,
      cherry_picks: []
    };
  }
  return map;
}
function formatModuleOption(mod, baseLevel, lang) {
  const tags = [];
  if (compareLevels(mod.frontmatter.min_level, baseLevel) > 0) {
    tags.push(
      lang === "id" ? `Dibuka cherry-pick (${mod.frontmatter.min_level})` : `Unlocked via cherry-pick (${mod.frontmatter.min_level})`
    );
  }
  if (mod.frontmatter.requires.length > 0) {
    const label = lang === "id" ? "Syarat" : "Requires";
    tags.push(
      `${label}: ${mod.frontmatter.requires.map((ref) => formatRequirementLabel(ref, lang)).join(", ")}`
    );
  }
  if (mod.frontmatter.auto_include.length > 0) {
    const label = lang === "id" ? "Otomatis tambah" : "Auto-includes";
    tags.push(`${label}: ${mod.frontmatter.auto_include.map((id) => `\`${id}\``).join(", ")}`);
  }
  const suffix = tags.length > 0 ? ` *(${tags.join(" | ")})*` : "";
  return `  - \`${mod.frontmatter.id}\` (**${mod.frontmatter.title}**): ${mod.frontmatter.description}${suffix}`;
}
function renderFilteredGroupsForDomain(catalog, disciplines, domain, baseLevel, lang) {
  const visible = catalog.getVisibleModules({
    disciplines,
    domain,
    includeInternal: false
  });
  if (visible.length === 0) {
    return [];
  }
  const groupNames = sortGroupNames(
    domain,
    Array.from(new Set(visible.map((m) => m.frontmatter.group)))
  );
  const lines = [];
  for (const group of groupNames) {
    const meta = getGroupMeta(domain, group, lang);
    const mods = visible.filter((m) => m.frontmatter.group === group);
    if (mods.length === 0) {
      continue;
    }
    const modeLabel = meta.multiple ? lang === "id" ? "Pilih 0 atau lebih" : "Select 0 or more" : lang === "id" ? "Pilih 1" : "Select 1";
    lines.push(`- [ ] **${meta.title}** *(${modeLabel})*: ${meta.description}`);
    for (const mod of mods) {
      lines.push(formatModuleOption(mod, baseLevel, lang));
    }
  }
  return lines;
}
function formatProfileLine2(disciplines) {
  return Object.entries(disciplines).sort(([a], [b]) => a.localeCompare(b, "en")).map(([id, entry]) => {
    const parts = [`${id}:${entry.level}`];
    if (entry.mode) parts.push(`mode=${entry.mode}`);
    if (entry.exposure) parts.push(`exposure=${entry.exposure}`);
    if (entry.cherry_picks && entry.cherry_picks.length > 0) {
      parts.push(`cherry_picks=[${entry.cherry_picks.join(", ")}]`);
    }
    return parts.join(" ");
  }).join("; ");
}
function getTargetSpecLabel(domain, highestLevel, unlockedSpecs, specDir, lang) {
  if (!isSpecDomain(domain)) {
    return lang === "id" ? "tanpa file SPEC (murni aturan GUIDE)" : "no SPEC file (pure GUIDE)";
  }
  const domainSpec = getSpecFilename(domain);
  if (highestLevel === "L1") {
    return `\`${specDir}/${PROJECT_BRIEF_FILENAME}\``;
  }
  if (highestLevel === "L2") {
    if (unlockedSpecs.has(domainSpec)) {
      return `\`${specDir}/${domainSpec}\``;
    }
    return `\`${specDir}/${PROJECT_SPEC_FILENAME}\``;
  }
  return `\`${specDir}/${domainSpec}\``;
}
function generateSpecChecklist(catalog, options = {}) {
  const profile = options.profile;
  const lang = options.lang ?? profile?.lang ?? DEFAULT_LANG;
  const disciplines = options.disciplines ?? profile?.disciplines ?? getDefaultDisciplines(catalog);
  const specDir = normalizeSpecDir(options.specDir ?? profile?.spec_dir);
  const outDir = normalizeOutDir(options.outDir ?? profile?.out_dir ?? "docs/guide");
  const activeDomains = deriveProfileDomains(catalog, disciplines, options.domains);
  const highestLevel = getHighestProfileLevel(disciplines);
  const primaryDiscipline = Object.keys(disciplines).sort((a, b) => a.localeCompare(b, "en"))[0] ?? "web";
  const allCherryPicks = Object.values(disciplines).flatMap((entry) => entry.cherry_picks ?? []);
  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);
  const specFiles = resolveSpecTemplateFiles({
    level: highestLevel,
    domains: activeDomains,
    cherryPicks: allCherryPicks,
    catalog,
    discipline: primaryDiscipline
  });
  const unlockedSpecs = new Set(specFiles.map((entry) => entry.targetName));
  const visibleCount = catalog.getVisibleModules({ disciplines, includeInternal: false }).length;
  const profileInline = formatProfileLine2(disciplines);
  const isId = lang === "id";
  const decisionTag = isId ? "`[Putusan]`" : "`[Decision]`";
  const proposalTag = isId ? "`[Usulan]`" : "`[Proposal]`";
  const openTag = isId ? "`[Terbuka]`" : "`[Open]`";
  const lines = [
    `<!-- specforge-spec-checklist | catalog v${catalog.version} | lang: ${lang} -->`,
    `<!-- Profile: ${profileInline} | Active domains: ${activeDomains.join(", ")} | Visible options: ${visibleCount} -->`,
    "",
    isId ? `# Checklist Diskusi Spesifikasi Proyek (\`specforge\` - ${highestLevel})` : `# Project Specification Discussion Checklist (\`specforge\` - ${highestLevel})`,
    "",
    isId ? `Dokumen ini sudah disaring otomatis sesuai profil proyek (**${profileInline}**). Gunakan sebagai panduan diskusi antara pemilik proyek dan AI agent sebelum mengisi \`.playbook/PLAYBOOK_FORM.md\` dan mengompilasi panduan di \`${outDir}/\`.` : `This checklist is filtered automatically to your active project profile (**${profileInline}**). Use it to guide technical specification discussions between the project owner and AI agent before checking options in \`.playbook/PLAYBOOK_FORM.md\` and compiling guides into \`${outDir}/\`.`
  ];
  if (warnings.length > 0) {
    lines.push("", isId ? "> **Peringatan Guardrail Cherry-Pick:**" : "> **Cherry-Pick Guardrail Warning:**");
    for (const w of warnings) {
      lines.push(`> - ${w.message}`);
    }
  }
  lines.push(
    "",
    "---",
    "",
    isId ? "## Batas Tegas: Dokumen SPEC vs Dokumen `*_GUIDE.md` (Wajib Dipatuhi AI)" : "## Strict Boundary: SPEC Documents vs `*_GUIDE.md` Files (Mandatory)",
    ""
  );
  if (isId) {
    lines.push(
      `| Tulis di \`${specDir}/*.md\` (**SPEC = APA & KENAPA**) | Jangan Tulis di SPEC (Sudah Ada di \`${outDir}/*_GUIDE.md\`) |`,
      "|---|---|",
      "| Tujuan produk, ruang lingkup rilis, alur pengguna, dan aturan bisnis spesifik | Aturan coding generik, konvensi framework, atau gaya lint |",
      "| Pilihan stack dan arsitektur yang disepakati beserta **alasan bisnis/teknisnya** | Penjabaran ulang standar keamanan OWASP, pola transaksi DB, atau hygiene Docker |",
      "| Daftar halaman, endpoint, entitas data, peran akses, dan integrasi pihak ketiga | Langkah teknis implementasi migrasi, retry queue, atau setup reverse proxy |",
      "| Target SLA/SLO, metrik bisnis, ambang alert, dan daftar data sensitif (PII) nyata | Checklist pengujian umum, Conventional Commits, atau prosedur CI standar |"
    );
  } else {
    lines.push(
      `| Write in \`${specDir}/*.md\` (**SPEC = WHAT & WHY**) | Do NOT Write in SPEC (Already Covered in \`${outDir}/*_GUIDE.md\`) |`,
      "|---|---|",
      "| Product goals, release scope, user flows, and project-specific business rules | Generic coding style, framework idioms, or lint rules |",
      "| Chosen stack and architectural decisions with **business or technical rationale** | Restating OWASP checklists, ACID transaction patterns, or Docker best practices |",
      "| Concrete pages, API endpoints, data entities, user roles, and third-party APIs | Generic migration syntax, retry-queue boilerplate, or proxy configuration rules |",
      "| Real SLO/SLA targets, business metrics, alert thresholds, and actual PII fields | Standard testing checklists, Conventional Commits, or generic CI steps |"
    );
  }
  lines.push(
    "",
    isId ? "## Instruksi Wajib untuk AI Coding Agent" : "## Mandatory Instructions for AI Coding Agents",
    ""
  );
  if (isId) {
    lines.push(
      "1. **Bahas bertahap, satu kelompok keputusan per giliran:** jangan membanjiri pengguna dengan seluruh pertanyaan sekaligus.",
      "2. **Aturan Edukatif Wajib (jelaskan mengapa ini penting):** setiap kali menawarkan pilihan arsitektur atau trade-off teknis, jelaskan **mengapa keputusan ini penting** dengan bahasa sederhana (dampak nyata ke biaya, keamanan, atau kecepatan pengerjaan) sebelum meminta pengguna memilih.",
      `3. **Tandai status setiap butir di dokumen SPEC:** ${decisionTag} (disepakati dan dikunci), ${proposalTag} (arah sementara yang masih bisa diubah), ${openTag} (butuh konfirmasi tambahan sebelum implementasi).`,
      `4. **Dokumen SPEC aktif untuk level ${highestLevel} (${specDir}/):**`,
      ...specFiles.map((f) => `   - \`${specDir}/${f.targetName}\``),
      ...highestLevel === "L4" ? ["   - `docs/adr/` (wajib untuk keputusan arsitektur penting)"] : [],
      "5. **Hormati kompatibilitas antar-modul:** perhatikan label *(Syarat: ...)* dan *(Otomatis tambah: ...)* agar kombinasi stack selalu valid."
    );
  } else {
    lines.push(
      "1. **Discuss incrementally, one decision group per turn:** do not overwhelm the user with every question at once.",
      "2. **Mandatory Educational Rule (explain why this matters):** whenever you present an architectural trade-off or module option, explain **why this decision matters** in plain language (concrete impact on reliability, security, cost, or speed) before asking the user to decide.",
      `3. **Tag every decision in SPEC files:** ${decisionTag} (agreed and locked), ${proposalTag} (working default, still open to change), ${openTag} (needs more input before implementation).`,
      `4. **Active SPEC files for level ${highestLevel} (${specDir}/):**`,
      ...specFiles.map((f) => `   - \`${specDir}/${f.targetName}\``),
      ...highestLevel === "L4" ? ["   - `docs/adr/` (required for major architectural decisions)"] : [],
      "5. **Respect module compatibility:** check *(Requires: ...)* and *(Auto-includes: ...)* notes so the final stack resolves cleanly."
    );
  }
  const rootSpecName = highestLevel === "L1" ? PROJECT_BRIEF_FILENAME : PROJECT_SPEC_FILENAME;
  lines.push(
    "",
    "---",
    "",
    isId ? `## 0. Konteks Proyek & Profil Aktif (\`${specDir}/${rootSpecName}\`)` : `## 0. Project Context & Active Profile (\`${specDir}/${rootSpecName}\`)`,
    "",
    isId ? `- **Proyek:** ${profile?.project_name ?? "(isi nama proyek)"}` : `- **Project:** ${profile?.project_name ?? "(enter project name)"}`,
    ...profile?.summary ? [isId ? `- **Ringkasan:** ${profile.summary}` : `- **Summary:** ${profile.summary}`] : [],
    isId ? `- **Profil:** \`${profileInline}\`` : `- **Profile:** \`${profileInline}\``,
    isId ? `- **Domain Aktif (${activeDomains.length}):** ${activeDomains.map((d) => `\`${d}\``).join(", ")}` : `- **Active Domains (${activeDomains.length}):** ${activeDomains.map((d) => `\`${d}\``).join(", ")}`,
    "",
    isId ? "- [ ] Konfirmasi ulang tujuan utama, pengguna target, dan daftar **Out of Scope** di dokumen SPEC induk." : "- [ ] Confirm core goals, target users, and the explicit **Out of Scope** list in the primary SPEC document.",
    ...highestLevel === "L3" || highestLevel === "L4" ? [
      isId ? `- [ ] Rinci alur pengguna dan aturan bisnis utama pada \`${specDir}/${FEATURE_SPEC_FILENAME}\`.` : `- [ ] Detail core user journeys and business rules in \`${specDir}/${FEATURE_SPEC_FILENAME}\`.`
    ] : []
  );
  const matchingPresets = catalog.presets.filter(
    (p) => disciplines[p.config.discipline] !== void 0 && p.config.level === highestLevel
  );
  if (matchingPresets.length > 0) {
    lines.push(
      "",
      isId ? "### Referensi Preset Sesuai Level" : "### Matching Level Presets",
      "",
      isId ? "| Preset ID | Domain | Ringkasan |" : "| Preset ID | Domains | Summary |",
      "|---|---|---|",
      ...matchingPresets.map(
        (p) => `| \`${p.config.id}\` | ${p.config.domains.join(", ")} | ${pickText(p.config.description, lang)} |`
      )
    );
  }
  let sectionNumber = 1;
  for (const domain of activeDomains) {
    const domainMeta = DOMAIN_META[domain];
    const { label } = getDomainLabel(domain, lang);
    const specLabel = getTargetSpecLabel(domain, highestLevel, unlockedSpecs, specDir, lang);
    const groupLines = renderFilteredGroupsForDomain(catalog, disciplines, domain, highestLevel, lang);
    const questions = DOMAIN_SPEC_QUESTIONS[domain][lang];
    lines.push(
      "",
      "---",
      "",
      `## ${sectionNumber}. ${label} (\`${domain}\` -> \`${domainMeta.guideFile}\` | ${specLabel})`,
      ""
    );
    sectionNumber += 1;
    if (isSpecDomain(domain)) {
      lines.push(
        isId ? `### A. Spesifikasi Proyek Konkret (Tulis ke ${specLabel})` : `### A. Concrete Project Specification (Write to ${specLabel})`
      );
      for (const question of questions) {
        lines.push(`- [ ] ${question}`);
      }
      lines.push("");
    } else {
      lines.push(
        isId ? `*Domain \`${domain}\` adalah panduan eksekusi murni (\`${getGuideFilename(domain)}\`) tanpa file SPEC terpisah.*` : `*Domain \`${domain}\` is a pure execution guide (\`${getGuideFilename(domain)}\`) with no separate SPEC file.*`,
        ""
      );
      for (const question of questions) {
        lines.push(`- [ ] ${question}`);
      }
      lines.push("");
    }
    if (groupLines.length > 0) {
      lines.push(
        isId ? "### B. Pilihan Modul Tersaring (Jelaskan *mengapa penting* sebelum mengunci pilihan)" : "### B. Filtered Module Options (Explain *why this matters* before locking choices)",
        ...groupLines
      );
    } else {
      lines.push(
        isId ? `*Hanya modul inti \`${domain}/_core\` yang aktif pada level ini (tidak ada opsi tambahan yang perlu dipilih).*` : `*Only the core \`${domain}/_core\` module applies at this level (no extra option modules required).*`
      );
    }
  }
  const bridgeGroupLines = renderFilteredGroupsForDomain(
    catalog,
    disciplines,
    "bridge",
    highestLevel,
    lang
  );
  if (bridgeGroupLines.length > 0) {
    const { label } = getDomainLabel("bridge", lang);
    lines.push(
      "",
      "---",
      "",
      `## ${sectionNumber}. ${label} (\`bridges\`)`,
      "",
      isId ? `### A. Kontrak Lintas-Domain (Catat di \`${specDir}/${rootSpecName}\`)` : `### A. Cross-Domain Contracts (Record in \`${specDir}/${rootSpecName}\`)`,
      ...DOMAIN_SPEC_QUESTIONS.bridge[lang].map((q) => `- [ ] ${q}`),
      "",
      isId ? "### B. Opsi Bridge Tersaring" : "### B. Filtered Bridge Options",
      ...bridgeGroupLines
    );
    sectionNumber += 1;
  }
  lines.push(
    "",
    "---",
    "",
    isId ? `## ${sectionNumber}. Langkah Selanjutnya (Kompilasi Panduan Teknis)` : `## ${sectionNumber}. Next Step (Compile Technical Guides)`,
    ""
  );
  if (isId) {
    lines.push(
      `Setelah seluruh keputusan kritis di \`${specDir}/\` berstatus **${decisionTag}**:`,
      "",
      "1. Centang `- [x]` modul yang disepakati pada `.playbook/PLAYBOOK_FORM.md`.",
      "2. Pratinjau tanpa menulis file ke disk:",
      "   ```bash",
      `   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang ${lang} --dry-run`,
      "   ```",
      `3. Kompilasi \`${outDir}/*_GUIDE.md\`, \`AGENTS.md\`, dan \`.playbook/manifest.json\`:`,
      "   ```bash",
      `   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang ${lang}`,
      "   ```",
      ""
    );
  } else {
    lines.push(
      `Once all critical decisions in \`${specDir}/\` are marked **${decisionTag}**:`,
      "",
      "1. Check `- [x]` for your agreed modules in `.playbook/PLAYBOOK_FORM.md`.",
      "2. Preview compatibility and output files without writing to disk:",
      "   ```bash",
      "   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --dry-run",
      "   ```",
      `3. Compile \`${outDir}/*_GUIDE.md\`, \`AGENTS.md\`, and \`.playbook/manifest.json\`:`,
      "   ```bash",
      "   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md",
      "   ```",
      ""
    );
  }
  return lines.join("\n").replace(/\r\n/g, "\n");
}

// cli/src/core/form.ts
var YamlFormConfigSchema = z2.object({
  lang: LangSchema.optional(),
  preset: z2.string().trim().nullable().optional(),
  disciplines: z2.record(z2.string().min(1), DisciplineProfileEntrySchema).optional(),
  domains: z2.array(DomainSchema).optional(),
  modules: z2.array(z2.string().trim().min(1)).optional(),
  out_dir: SafeRelativeDirSchema.optional(),
  outDir: SafeRelativeDirSchema.optional(),
  spec_dir: SafeRelativeDirSchema.optional(),
  specDir: SafeRelativeDirSchema.optional()
}).strict();
function normalizeDisciplinesRecord(input) {
  const result = {};
  for (const id of Object.keys(input).sort((a, b) => a.localeCompare(b, "en"))) {
    const entry = input[id];
    result[id] = {
      level: entry.level,
      ...entry.mode !== void 0 ? { mode: entry.mode } : {},
      ...entry.exposure !== void 0 ? { exposure: entry.exposure } : {},
      cherry_picks: Array.from(new Set(entry.cherry_picks ?? []))
    };
  }
  return result;
}
function buildStandaloneDisciplines(catalog) {
  if (catalog.disciplines.length === 0) {
    return { web: { level: "L4", mode: "fullstack", cherry_picks: [] } };
  }
  const result = {};
  for (const disc of catalog.disciplines) {
    result[disc.config.id] = {
      level: "L4",
      ...disc.config.levels.L4.default_mode ? { mode: disc.config.levels.L4.default_mode } : {},
      cherry_picks: []
    };
  }
  return result;
}
function collectAutoSelectedCherryPickModules(catalog, disciplines) {
  const autoModules = [];
  for (const [discId, entry] of Object.entries(disciplines)) {
    for (const cpId of entry.cherry_picks) {
      const bundle = catalog.getCapabilityBundle(discId, cpId);
      if (!bundle || !bundle.allowed_base_levels.includes(entry.level)) {
        continue;
      }
      autoModules.push(...bundle.auto_select_modules);
    }
  }
  return autoModules;
}
function resolveFormState(catalog, options) {
  const profile = options.profile;
  const lang = options.lang ?? profile?.lang ?? DEFAULT_LANG;
  const outDir = normalizeOutDir(options.outDir ?? profile?.out_dir ?? "docs/guide");
  const specDir = normalizeSpecDir(options.specDir ?? profile?.spec_dir ?? "docs/spec");
  if (options.presetId) {
    const preset = catalog.getPreset(options.presetId);
    if (!preset) {
      const available = catalog.presets.map((p) => p.config.id).join(", ") || "(none)";
      throw new Error(`Unknown preset "${options.presetId}". Available presets: ${available}`);
    }
    const disciplines2 = options.disciplines ? normalizeDisciplinesRecord(options.disciplines) : profile ? normalizeDisciplinesRecord(profile.disciplines) : {
      [preset.config.discipline]: {
        level: preset.config.level,
        ...preset.config.mode ? { mode: preset.config.mode } : {},
        ...preset.config.exposure ? { exposure: preset.config.exposure } : {},
        cherry_picks: [...preset.config.cherry_picks]
      }
    };
    const domains2 = deriveProfileDomains(
      catalog,
      disciplines2,
      options.domains ?? preset.config.domains
    );
    const autoModules2 = collectAutoSelectedCherryPickModules(catalog, disciplines2);
    return {
      lang,
      preset: preset.config.id,
      disciplines: disciplines2,
      domains: domains2,
      checkedDomains: new Set(domains2),
      checkedModules: /* @__PURE__ */ new Set([
        ...preset.config.modules,
        ...autoModules2,
        ...options.selectedModules ?? []
      ]),
      outDir,
      specDir,
      highestLevel: getHighestProfileLevel(disciplines2)
    };
  }
  const rawDisciplines = options.disciplines ?? profile?.disciplines;
  const disciplines = rawDisciplines ? normalizeDisciplinesRecord(rawDisciplines) : buildStandaloneDisciplines(catalog);
  const domains = rawDisciplines ? deriveProfileDomains(catalog, disciplines, options.domains) : options.domains && options.domains.length > 0 ? DOMAINS.filter((d) => options.domains.includes(d)) : [...DOMAINS];
  const autoModules = collectAutoSelectedCherryPickModules(catalog, disciplines);
  return {
    lang,
    preset: null,
    disciplines,
    domains,
    checkedDomains: new Set(domains),
    checkedModules: /* @__PURE__ */ new Set([...autoModules, ...options.selectedModules ?? []]),
    outDir,
    specDir,
    highestLevel: getHighestProfileLevel(disciplines)
  };
}
function formatModuleNotes(mod, baseLevel, lang) {
  const notes = [];
  if (compareLevels(mod.frontmatter.min_level, baseLevel) > 0) {
    notes.push(
      lang === "id" ? `Cherry-pick ${mod.frontmatter.min_level}` : `Cherry-pick ${mod.frontmatter.min_level}`
    );
  }
  if (mod.frontmatter.requires.length > 0) {
    const label = lang === "id" ? "Syarat" : "Requires";
    notes.push(
      `${label}: ${mod.frontmatter.requires.map((ref) => formatRequirementLabel(ref, lang)).join(", ")}`
    );
  }
  if (mod.frontmatter.auto_include.length > 0) {
    const label = lang === "id" ? "Otomatis tambah" : "Auto-includes";
    notes.push(`${label}: ${mod.frontmatter.auto_include.map((id) => `\`${id}\``).join(", ")}`);
  }
  return notes.length > 0 ? ` *(${notes.join(" | ")})*` : "";
}
function formatDisciplinesCompact(disciplines) {
  return Object.entries(disciplines).sort(([a], [b]) => a.localeCompare(b, "en")).map(([id, entry]) => {
    const parts = [id, entry.level];
    if (entry.mode) parts.push(`mode=${entry.mode}`);
    if (entry.exposure) parts.push(`exposure=${entry.exposure}`);
    if (entry.cherry_picks.length > 0) {
      parts.push(`cherry_picks=${entry.cherry_picks.join("+")}`);
    }
    return parts.join(":");
  }).join("; ");
}
function parseDisciplinesCompact(raw) {
  const result = {};
  const chunks = raw.split(";").map((chunk) => chunk.trim()).filter(Boolean);
  for (const chunk of chunks) {
    const tokens = chunk.split(":").map((t) => t.trim());
    const discId = tokens[0];
    const levelToken = tokens[1];
    if (!discId || !levelToken) {
      continue;
    }
    const levelParsed = LevelSchema.safeParse(levelToken.toUpperCase());
    if (!levelParsed.success) {
      throw new Error(`Invalid level "${levelToken}" in disciplines setting "${chunk}"`);
    }
    let mode;
    let exposure;
    let cherryPicks = [];
    for (const token of tokens.slice(2)) {
      if (token.startsWith("mode=")) {
        const val = token.slice("mode=".length).trim();
        if (val) mode = val;
      } else if (token.startsWith("exposure=")) {
        const val = token.slice("exposure=".length).trim();
        if (val) exposure = val;
      } else if (token.startsWith("cherry_picks=")) {
        const val = token.slice("cherry_picks=".length).trim();
        cherryPicks = val.split("+").map((item) => item.trim()).filter(Boolean);
      }
    }
    result[discId] = {
      level: levelParsed.data,
      ...mode ? { mode } : {},
      ...exposure ? { exposure } : {},
      cherry_picks: cherryPicks
    };
  }
  return result;
}
function getVisibleGroupsForDomain(catalog, disciplines, domain) {
  const visible = catalog.getVisibleModules({
    disciplines,
    domain,
    includeInternal: false
  });
  if (visible.length === 0) {
    return [];
  }
  const groupNames = sortGroupNames(
    domain,
    Array.from(new Set(visible.map((m) => m.frontmatter.group)))
  );
  return groupNames.map((group) => ({
    group,
    mods: visible.filter((m) => m.frontmatter.group === group)
  })).filter((entry) => entry.mods.length > 0);
}
function generateMarkdownForm(catalog, options = {}) {
  const state = resolveFormState(catalog, options);
  const { lang, disciplines, domains, checkedDomains, checkedModules, outDir, specDir, preset } = state;
  const isId = lang === "id";
  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);
  const discEntries = Object.entries(disciplines);
  const primaryDisc = discEntries[0];
  const isSingleDiscipline = discEntries.length === 1;
  const lines = [
    `<!-- specforge-form:md | catalog v${catalog.version} | lang: ${lang} -->`,
    `<!-- Filtered to profile: ${formatDisciplinesCompact(disciplines)} | Active domains: ${domains.join(", ")} -->`,
    "",
    isId ? "# Formulir Pemilihan Modul Playbook (`specforge`)" : "# Playbook Module Selection Form (`specforge`)",
    "",
    isId ? `Formulir ini disaring sesuai profil proyek Anda. Centang pilihan yang telah disepakati di \`${specDir}/\`, lalu kompilasi panduan ke \`${outDir}/\`.` : `This form is filtered to your project profile. Check the options agreed in \`${specDir}/\`, then compile your guides into \`${outDir}/\`.`
  ];
  if (warnings.length > 0) {
    lines.push("", isId ? "> **Peringatan Guardrail Cherry-Pick:**" : "> **Cherry-Pick Guardrail Warning:**");
    for (const w of warnings) {
      lines.push(`> - ${w.message}`);
    }
  }
  lines.push(
    "",
    isId ? "## Cara Menggunakan Formulir Ini" : "## How to Use This Form",
    "",
    ...isId ? [
      "1. Verifikasi **Domain Aktif** dan centang opsi modul dengan mengubah `- [ ]` menjadi `- [x]`.",
      "2. Pratinjau kompatibilitas dan daftar file tanpa menulis ke disk:",
      "   ```bash",
      `   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang ${lang} --dry-run`,
      "   ```",
      "3. Kompilasi panduan final ke proyek:",
      "   ```bash",
      `   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --lang ${lang}`,
      "   ```"
    ] : [
      "1. Verify **Active Domains** and check agreed options by changing `- [ ]` to `- [x]`.",
      "2. Preview compatibility and output files without writing to disk:",
      "   ```bash",
      "   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md --dry-run",
      "   ```",
      "3. Compile the final guides into your project:",
      "   ```bash",
      "   pnpm dlx github:Ardiyanto24/specforge init --config .playbook/PLAYBOOK_FORM.md",
      "   ```"
    ],
    "",
    "---",
    "",
    isId ? "## Pengaturan Proyek" : "## Project Settings",
    "",
    isId ? "Ubah nilai di dalam tanda backtick jika perlu:" : "Edit values inside backticks if needed:",
    "",
    `- lang: \`${lang}\``,
    `- out_dir: \`${outDir}\``,
    `- spec_dir: \`${specDir}\``,
    `- preset: \`${preset ?? ""}\``
  );
  if (isSingleDiscipline) {
    const [discId, entry] = primaryDisc;
    lines.push(
      `- discipline: \`${discId}\``,
      `- level: \`${entry.level}\``,
      `- mode: \`${entry.mode ?? ""}\``,
      `- exposure: \`${entry.exposure ?? ""}\``,
      `- cherry_picks: \`${entry.cherry_picks.join(", ")}\``
    );
  } else {
    lines.push(`- disciplines: \`${formatDisciplinesCompact(disciplines)}\``);
  }
  const relevantPresets = catalog.presets.filter((p) => disciplines[p.config.discipline] !== void 0);
  if (relevantPresets.length > 0) {
    lines.push(
      "",
      "---",
      "",
      isId ? "## Referensi Preset Cepat" : "## Quick Preset Reference",
      "",
      isId ? "| Preset ID | Level | Domain | Ringkasan |" : "| Preset ID | Level | Domains | Summary |",
      "|---|---|---|---|",
      ...relevantPresets.map(
        (p) => `| \`${p.config.id}\` | ${p.config.level} | ${p.config.domains.join(", ")} | ${pickText(p.config.description, lang)} |`
      )
    );
  }
  lines.push(
    "",
    "---",
    "",
    isId ? "## Domain Aktif" : "## Active Domains",
    "",
    isId ? "Modul `_core` dan delta disiplin untuk setiap domain aktif otomatis disertakan saat kompilasi." : "The `_core` module and discipline delta for each active domain are included automatically during compilation.",
    ""
  );
  for (const domain of domains) {
    const meta = DOMAIN_META[domain];
    const { label, hint, description } = getDomainLabel(domain, lang);
    const mark = checkedDomains.has(domain) ? "x" : " ";
    const specNote = meta.specFile ? ` + \`${meta.specFile}\`` : isId ? " *(panduan murni)*" : " *(pure guide)*";
    lines.push(`- [${mark}] \`${domain}\` **${label}** (\`${hint}\`${specNote}): ${description}`);
  }
  const activeDomainSet = new Set(domains);
  let sectionNum = 1;
  for (const domain of DOMAIN_SECTION_ORDER) {
    if (domain !== "bridge" && !activeDomainSet.has(domain)) {
      continue;
    }
    const groups = getVisibleGroupsForDomain(catalog, disciplines, domain);
    if (groups.length === 0) {
      continue;
    }
    const domainMeta = DOMAIN_META[domain];
    const { label } = getDomainLabel(domain, lang);
    lines.push("", "---", "", `## ${sectionNum}. ${label}`, "");
    sectionNum += 1;
    if (domain === "bridge") {
      lines.push(
        isId ? "Modul `bridges/conventions/_core` otomatis disertakan ketika minimal satu bridge dipilih." : "Module `bridges/conventions/_core` is automatically included whenever at least one bridge is active."
      );
    } else {
      lines.push(
        isId ? `Modul wajib \`${domain}/_core\` otomatis ikut saat domain \`${domain}\` aktif. Output: \`${domainMeta.guideFile}\`.` : `Core module \`${domain}/_core\` is included automatically when \`${domain}\` is active. Output: \`${domainMeta.guideFile}\`.`
      );
    }
    for (const { group, mods } of groups) {
      const groupMeta = getGroupMeta(domain, group, lang);
      const modeLabel = groupMeta.multiple ? isId ? "Pilih 0 atau lebih" : "Select 0 or more" : isId ? "Pilih 1" : "Select 1";
      lines.push("", `### ${groupMeta.title} (${modeLabel})`, "", groupMeta.description, "");
      for (const mod of mods) {
        const mark = checkedModules.has(mod.frontmatter.id) ? "x" : " ";
        const notes = formatModuleNotes(mod, state.highestLevel, lang);
        lines.push(
          `- [${mark}] \`${mod.frontmatter.id}\` **${mod.frontmatter.title}**: ${mod.frontmatter.description}${notes}`
        );
      }
    }
  }
  lines.push(
    "",
    "---",
    "",
    isId ? "## Catatan Diskusi (Opsional)" : "## Discussion Notes (Optional)",
    "",
    isId ? "Bagian ini diabaikan oleh CLI. Catat pengecualian khusus untuk `AGENTS.md` jika ada." : "This section is ignored by the CLI. Record any project-specific exceptions for `AGENTS.md` here.",
    ""
  );
  return lines.join("\n").replace(/\r\n/g, "\n");
}
function generateYamlForm(catalog, options = {}) {
  const state = resolveFormState(catalog, options);
  const { lang, disciplines, domains, checkedDomains, checkedModules, outDir, specDir, preset } = state;
  const isId = lang === "id";
  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);
  const lines = [
    `# specforge-form:yaml | catalog v${catalog.version} | lang: ${lang}`,
    isId ? "# Hapus tanda komentar (#) pada modul yang ingin dipakai, lalu jalankan:" : "# Uncomment the modules you want to enable, then run:",
    `#   pnpm dlx github:Ardiyanto24/specforge init --config playbook.form.yaml --lang ${lang} --dry-run`,
    `#   pnpm dlx github:Ardiyanto24/specforge init --config playbook.form.yaml --lang ${lang}`
  ];
  if (warnings.length > 0) {
    lines.push("#");
    for (const w of warnings) {
      lines.push(`# WARNING: ${w.message}`);
    }
  }
  lines.push(
    "",
    `lang: ${lang}`,
    `out_dir: ${outDir}`,
    `spec_dir: ${specDir}`,
    `preset: ${preset ?? "null"}`,
    "",
    "disciplines:"
  );
  for (const [discId, entry] of Object.entries(disciplines)) {
    lines.push(`  ${discId}:`);
    lines.push(`    level: ${entry.level}`);
    if (entry.mode) {
      lines.push(`    mode: ${entry.mode}`);
    }
    if (entry.exposure) {
      lines.push(`    exposure: ${entry.exposure}`);
    }
    if (entry.cherry_picks.length > 0) {
      lines.push("    cherry_picks:");
      for (const cp of entry.cherry_picks) {
        lines.push(`      - ${cp}`);
      }
    } else {
      lines.push("    cherry_picks: []");
    }
  }
  lines.push("", "domains:");
  for (const domain of domains) {
    const prefix = checkedDomains.has(domain) ? "  - " : "  # - ";
    const { hint } = getDomainLabel(domain, lang);
    lines.push(`${prefix}${domain} # ${hint}`);
  }
  const activeDomainSet = new Set(domains);
  const moduleLines = [];
  for (const domain of DOMAIN_SECTION_ORDER) {
    if (domain !== "bridge" && !activeDomainSet.has(domain)) {
      continue;
    }
    const groups = getVisibleGroupsForDomain(catalog, disciplines, domain);
    if (groups.length === 0) {
      continue;
    }
    const { label } = getDomainLabel(domain, lang);
    moduleLines.push("", `  # === ${label} ===`);
    for (const { group, mods } of groups) {
      const groupMeta = getGroupMeta(domain, group, lang);
      const modeLabel = groupMeta.multiple ? "multi-select" : isId ? "pilih 1" : "select 1";
      moduleLines.push(`  # ${groupMeta.title} (${modeLabel})`);
      for (const mod of mods) {
        const prefix = checkedModules.has(mod.frontmatter.id) ? "  - " : "  # - ";
        const reqSuffix = mod.frontmatter.requires.length > 0 ? ` [${isId ? "syarat" : "requires"}: ${mod.frontmatter.requires.join(", ")}]` : "";
        moduleLines.push(`${prefix}${mod.frontmatter.id} # ${mod.frontmatter.title}${reqSuffix}`);
      }
    }
  }
  if (checkedModules.size === 0) {
    lines.push("", "modules: []", ...moduleLines);
  } else {
    lines.push("", "modules:", ...moduleLines);
  }
  lines.push("");
  return lines.join("\n").replace(/\r\n/g, "\n");
}
function stripFencedCodeBlocks(content) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let inFence = false;
  for (const line of lines) {
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence) {
      out.push(line);
    }
  }
  return out.join("\n");
}
function parseMarkdownForm(content, sourceLabel) {
  const cleaned = stripFencedCodeBlocks(content);
  const lines = cleaned.split("\n");
  let lang;
  let outDir;
  let specDir;
  let preset = null;
  let singleDiscipline;
  let singleLevel;
  let singleMode;
  let singleExposure;
  let singleCherryPicks = [];
  let compactDisciplines;
  const domains = [];
  const modules = [];
  const domainSet = new Set(DOMAINS);
  const settingRe = /^-\s+(lang|out_dir|spec_dir|preset|discipline|disciplines|level|mode|exposure|cherry_picks)\s*:\s*`([^`]*)`/i;
  const checkedItemRe = /^-\s+\[[xX]\]\s+`([^`]+)`/;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const settingMatch = settingRe.exec(line);
    if (settingMatch) {
      const key = settingMatch[1].toLowerCase();
      const value = settingMatch[2].trim();
      if (key === "lang" && value.length > 0) {
        const parsed = LangSchema.safeParse(value.toLowerCase());
        if (!parsed.success) {
          throw new Error(`Invalid lang "${value}" in ${sourceLabel}`);
        }
        lang = parsed.data;
      } else if (key === "out_dir" && value.length > 0) {
        outDir = normalizeOutDir(value);
      } else if (key === "spec_dir" && value.length > 0) {
        specDir = normalizeSpecDir(value);
      } else if (key === "preset" && value.length > 0 && value.toLowerCase() !== "null") {
        preset = value;
      } else if (key === "discipline" && value.length > 0) {
        singleDiscipline = value;
      } else if (key === "level" && value.length > 0) {
        const parsed = LevelSchema.safeParse(value.toUpperCase());
        if (!parsed.success) {
          throw new Error(`Invalid level "${value}" in ${sourceLabel}`);
        }
        singleLevel = parsed.data;
      } else if (key === "mode" && value.length > 0) {
        singleMode = value;
      } else if (key === "exposure" && value.length > 0) {
        singleExposure = value;
      } else if (key === "cherry_picks") {
        singleCherryPicks = value.split(",").map((item) => item.trim()).filter((item) => item.length > 0 && item.toLowerCase() !== "none");
      } else if (key === "disciplines" && value.length > 0) {
        compactDisciplines = parseDisciplinesCompact(value);
      }
      continue;
    }
    const checkMatch = checkedItemRe.exec(line);
    if (checkMatch) {
      const token = checkMatch[1].trim();
      if (domainSet.has(token)) {
        if (!domains.includes(token)) {
          domains.push(token);
        }
      } else if (token.includes("/")) {
        if (!modules.includes(token)) {
          modules.push(token);
        }
      }
    }
  }
  let disciplines = compactDisciplines;
  if (!disciplines && singleDiscipline && singleLevel) {
    disciplines = {
      [singleDiscipline]: {
        level: singleLevel,
        ...singleMode ? { mode: singleMode } : {},
        ...singleExposure ? { exposure: singleExposure } : {},
        cherry_picks: singleCherryPicks
      }
    };
  }
  if (domains.length === 0 && !preset) {
    throw new Error(
      `Markdown form ${sourceLabel} has no checked domains (- [x] \`domain\`) and no preset.`
    );
  }
  return {
    format: "md",
    ...lang ? { lang } : {},
    preset,
    ...disciplines ? { disciplines } : {},
    domains,
    modules,
    ...outDir ? { outDir } : {},
    ...specDir ? { specDir } : {}
  };
}
function parseYamlForm(content, sourceLabel) {
  let raw;
  try {
    raw = yaml4.load(content);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse YAML in ${sourceLabel}: ${msg}`);
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`Form file ${sourceLabel} must contain a valid YAML mapping.`);
  }
  const parsed = YamlFormConfigSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    throw new Error(`Invalid YAML form in ${sourceLabel}: ${issues}`);
  }
  const data = parsed.data;
  const preset = data.preset && data.preset.length > 0 ? data.preset : null;
  const domains = data.domains ?? [];
  const modules = data.modules ?? [];
  if (domains.length === 0 && !preset) {
    throw new Error(
      `YAML form ${sourceLabel} must declare at least one entry in "domains" or set "preset".`
    );
  }
  const rawOutDir = data.out_dir ?? data.outDir;
  const rawSpecDir = data.spec_dir ?? data.specDir;
  return {
    format: "yaml",
    ...data.lang ? { lang: data.lang } : {},
    preset,
    ...data.disciplines ? { disciplines: data.disciplines } : {},
    domains,
    modules,
    ...rawOutDir ? { outDir: normalizeOutDir(rawOutDir) } : {},
    ...rawSpecDir ? { specDir: normalizeSpecDir(rawSpecDir) } : {}
  };
}
function parseFormConfig(filePath, content) {
  const lower = filePath.toLowerCase();
  const isMd = lower.endsWith(".md") || lower.endsWith(".markdown") || content.includes("specforge-form:md");
  if (isMd) {
    return parseMarkdownForm(content, filePath);
  }
  return parseYamlForm(content, filePath);
}
function parseFormFile(filePath) {
  const content = readFileSync6(filePath, "utf8");
  return parseFormConfig(filePath, content);
}

// cli/src/core/web-form.ts
function getBilingualGroupMeta(domain, group) {
  const key = `${domain}/${group}`;
  const found = GROUP_META[key];
  if (found) {
    return {
      title: found.title,
      description: found.description,
      multiple: found.multiple
    };
  }
  const title = group.split(/[-_]/).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
  return {
    title: { en: title, id: title },
    description: { en: `Options for ${key}.`, id: `Pilihan untuk grup ${key}.` },
    multiple: group === "addons"
  };
}
function toEmbeddedModule(mod) {
  return {
    id: mod.frontmatter.id,
    domain: mod.frontmatter.domain,
    group: mod.frontmatter.group,
    title: mod.frontmatter.title,
    description: mod.frontmatter.description,
    order: mod.frontmatter.order,
    disciplines: [...mod.frontmatter.disciplines],
    min_level: mod.frontmatter.min_level,
    max_level: mod.frontmatter.max_level,
    provides: [...mod.frontmatter.provides],
    requires: [...mod.frontmatter.requires],
    conflicts: [...mod.frontmatter.conflicts],
    auto_include: [...mod.frontmatter.auto_include]
  };
}
function buildWebFormPayload(catalog, options = {}) {
  const defaultLang = options.defaultLang ?? DEFAULT_LANG;
  const sections = [];
  let sectionIdx = 1;
  for (const domain of DOMAIN_SECTION_ORDER) {
    const domainMeta = DOMAIN_META[domain];
    const domainSelectable = catalog.getModulesByDomain(domain).filter((mod) => !isInternalModule(mod));
    const groupNames = sortGroupNames(
      domain,
      Array.from(new Set(domainSelectable.map((m) => m.frontmatter.group)))
    );
    const groups = [];
    for (const group of groupNames) {
      const groupMeta = getBilingualGroupMeta(domain, group);
      const mods = domainSelectable.filter((m) => m.frontmatter.group === group).map(toEmbeddedModule);
      if (mods.length === 0) continue;
      groups.push({
        key: `${domain}/${group}`,
        domain,
        group,
        title: groupMeta.title,
        description: groupMeta.description,
        multiple: groupMeta.multiple,
        modules: mods
      });
    }
    if (groups.length === 0) continue;
    sections.push({
      index: String(sectionIdx).padStart(2, "0"),
      domain,
      label: domainMeta.label,
      hint: domainMeta.hint,
      description: domainMeta.description,
      guideFile: domainMeta.guideFile,
      specFile: domainMeta.specFile,
      groups
    });
    sectionIdx += 1;
  }
  const disciplines = catalog.disciplines.map((disc) => ({
    id: disc.config.id,
    name: disc.config.name,
    description: disc.config.description,
    modes: disc.config.modes,
    exposures: disc.config.exposures,
    levels: disc.config.levels,
    warningThreshold: disc.capabilities?.guardrail.warning_threshold ?? 3,
    capabilities: disc.capabilities ? [...disc.capabilities.capabilities] : []
  }));
  const presets = catalog.presets.map((p) => ({
    id: p.config.id,
    discipline: p.config.discipline,
    level: p.config.level,
    ...p.config.mode ? { mode: p.config.mode } : {},
    ...p.config.exposure ? { exposure: p.config.exposure } : {},
    cherry_picks: [...p.config.cherry_picks],
    title: p.config.title,
    description: p.config.description,
    domains: [...p.config.domains],
    modules: [...p.config.modules]
  }));
  return {
    version: catalog.version,
    defaultLang,
    repoUrl: "https://github.com/Ardiyanto24/specforge",
    cliPrefix: "pnpm dlx github:Ardiyanto24/specforge",
    levels: LEVELS,
    domains: DOMAINS,
    specDomains: SPEC_DOMAINS,
    domainGuideFiles: { ...DOMAIN_GUIDE_FILES },
    domainSpecFiles: { ...DOMAIN_SPEC_FILES },
    domainMeta: DOMAIN_META,
    capabilityLabels: CAPABILITY_LABELS,
    disciplines,
    presets,
    sections,
    allModules: catalog.modules.map(toEmbeddedModule)
  };
}
function safeJsonForScriptTag(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
function generateWebFormHtml(catalog, options = {}) {
  const payload = buildWebFormPayload(catalog, options);
  const selectableCount = catalog.modules.filter((m) => !isInternalModule(m)).length;
  const serialized = safeJsonForScriptTag(payload);
  const html = `<!DOCTYPE html>
<html lang="${payload.defaultLang}" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>specforge v${payload.version} | Playbook Architecture Configurator</title>
  <style>
    :root {
      --bg: #f8f6f2;
      --surface: #ffffff;
      --surface-muted: #f0ece4;
      --border: #d9d3c7;
      --border-strong: #8a8478;
      --text: #171c22;
      --text-muted: #505862;
      --accent: #a23e07;
      --accent-hover: #863205;
      --accent-soft: #fff4ea;
      --accent-text: #8c3305;
      --accent-contrast: #ffffff;
      --ok-bg: #ecfdf3;
      --ok-border: #15803d;
      --ok-text: #14532d;
      --warn-bg: #fef6e7;
      --warn-border: #b45309;
      --warn-text: #7c3f06;
      --err-bg: #fef2f2;
      --err-border: #dc2626;
      --err-text: #991b1b;
      --focus: #a23e07;
      --radius-sm: 6px;
      --radius-md: 10px;
      --font-sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    [data-theme="dark"] {
      --bg: #13161a;
      --surface: #1b2027;
      --surface-muted: #232a33;
      --border: #333c48;
      --border-strong: #6e7987;
      --text: #edf1f5;
      --text-muted: #a6b0bc;
      --accent: #f29d38;
      --accent-hover: #f6b05c;
      --accent-soft: #2d2115;
      --accent-text: #f29d38;
      --accent-contrast: #17120c;
      --ok-bg: #12291c;
      --ok-border: #22c55e;
      --ok-text: #86efac;
      --warn-bg: #2c210e;
      --warn-border: #f59e0b;
      --warn-text: #fcd34d;
      --err-bg: #311618;
      --err-border: #f87171;
      --err-text: #fecaca;
      --focus: #f29d38;
    }

    *, *::before, *::after { box-sizing: border-box; }

    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      line-height: 1.55;
      overflow-x: hidden;
    }

    button, a[href], select, summary, input[type="checkbox"], input[type="radio"], label[for] {
      cursor: pointer;
    }

    button:disabled, input:disabled, select:disabled {
      cursor: not-allowed;
    }

    :focus-visible {
      outline: 2px solid var(--focus);
      outline-offset: 2px;
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        scroll-behavior: auto !important;
        transition: none !important;
      }
    }

    .skip-link {
      position: absolute;
      left: -9999px;
      top: 8px;
      z-index: 100;
      padding: 10px 14px;
      background: var(--accent);
      color: var(--accent-contrast);
      border-radius: var(--radius-sm);
      font-weight: 700;
      text-decoration: none;
    }

    .skip-link:focus {
      left: 12px;
    }

    .topbar {
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }

    .topbar-inner {
      max-width: 1360px;
      margin: 0 auto;
      padding: 16px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .brand {
      min-width: 0;
    }

    .brand-row {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 10px;
    }

    .brand h1 {
      margin: 0;
      font-size: clamp(1.2rem, 1.8vw, 1.48rem);
      line-height: 1.25;
      letter-spacing: -0.015em;
    }

    .version-mark {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--accent-text);
      background: var(--accent-soft);
      border: 1px solid var(--accent);
      padding: 2px 8px;
      border-radius: 4px;
    }

    .brand p {
      margin: 4px 0 0;
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .segmented {
      display: inline-flex;
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-sm);
      overflow: hidden;
      background: var(--surface);
    }

    .segmented button {
      min-height: 44px;
      min-width: 48px;
      padding: 8px 12px;
      border: 0;
      background: transparent;
      color: var(--text);
      font-weight: 700;
      font-size: 0.84rem;
    }

    .segmented button + button {
      border-left: 1px solid var(--border-strong);
    }

    .segmented button[aria-pressed="true"] {
      background: var(--accent);
      color: var(--accent-contrast);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 8px 14px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--text);
      font-size: 0.875rem;
      font-weight: 600;
      text-decoration: none;
    }

    .btn:hover:not(:disabled) {
      background: var(--surface-muted);
    }

    .btn:active:not(:disabled) {
      transform: translateY(1px);
    }

    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-contrast);
    }

    .btn-primary:hover:not(:disabled) {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
    }

    .btn-warn {
      background: var(--warn-bg);
      border-color: var(--warn-border);
      color: var(--warn-text);
    }

    .btn:disabled {
      opacity: 0.5;
    }

    .section-nav {
      border-bottom: 1px solid var(--border);
      background: var(--surface-muted);
    }

    .section-nav-inner {
      max-width: 1360px;
      margin: 0 auto;
      padding: 6px 20px;
      display: flex;
      gap: 6px;
      overflow-x: auto;
    }

    .nav-link {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      color: var(--text);
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: 600;
      white-space: nowrap;
      border: 1px solid transparent;
    }

    .nav-link:hover {
      background: var(--surface);
      border-color: var(--border);
    }

    .workspace {
      max-width: 1360px;
      margin: 0 auto;
      padding: 24px 20px 56px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) 390px;
      gap: 24px;
      align-items: start;
    }

    @media (max-width: 1040px) {
      .workspace {
        grid-template-columns: minmax(0, 1fr);
        padding: 18px 16px 44px;
        gap: 18px;
      }
      .sidebar {
        position: static;
      }
    }

    @media (max-width: 640px) {
      .topbar-inner {
        padding: 12px 14px;
      }
      .section-nav-inner {
        padding: 6px 14px;
      }
      .workspace {
        padding: 14px 14px 40px;
      }
      .panel {
        padding: 16px;
      }
    }

    .main-col {
      min-width: 0;
    }

    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      margin-bottom: 20px;
    }

    .panel h2 {
      margin: 0 0 6px;
      font-size: clamp(1.02rem, 1.4vw, 1.15rem);
      line-height: 1.3;
    }

    .panel h3 {
      margin: 14px 0 6px;
      font-size: 0.92rem;
    }

    .panel-sub {
      margin: 0 0 16px;
      font-size: 0.9rem;
      color: var(--text-muted);
    }

    .preset-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 10px;
    }

    .preset-btn {
      text-align: left;
      padding: 12px 14px;
      min-height: 44px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .preset-btn:hover {
      border-color: var(--accent);
    }

    .preset-btn[aria-pressed="true"] {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .preset-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      width: 100%;
    }

    .preset-title {
      font-weight: 700;
      font-size: 0.9rem;
    }

    .level-tag {
      font-family: var(--font-mono);
      font-size: 0.75rem;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 4px;
      background: var(--surface-muted);
      border: 1px solid var(--border-strong);
      color: var(--text);
      flex-shrink: 0;
    }

    .preset-id {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      color: var(--accent-text);
      word-break: break-all;
    }

    .preset-desc {
      font-size: 0.82rem;
      color: var(--text-muted);
    }

    .controls-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 12px;
      margin-bottom: 14px;
    }

    .field label {
      display: block;
      font-size: 0.82rem;
      font-weight: 600;
      margin-bottom: 4px;
    }

    .field input[type="text"],
    .field input[type="search"],
    .field select {
      width: 100%;
      min-height: 44px;
      padding: 8px 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--text);
      font-size: 0.9rem;
      font-family: var(--font-sans);
    }

    .level-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
      margin-bottom: 14px;
    }

    .level-card {
      text-align: left;
      padding: 12px 14px;
      min-height: 44px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .level-card:hover {
      border-color: var(--accent);
    }

    .level-card[aria-pressed="true"] {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .level-card-head {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: 0.9rem;
    }

    .level-summary-box {
      border: 1px solid var(--border);
      background: var(--bg);
      border-radius: var(--radius-sm);
      padding: 14px;
      margin-bottom: 14px;
      font-size: 0.86rem;
    }

    .level-summary-cols {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 14px;
      margin-top: 8px;
    }

    .level-summary-box ul {
      margin: 6px 0 0;
      padding-left: 18px;
    }

    .level-summary-box li {
      margin-bottom: 4px;
    }

    .warning-banner {
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--warn-border);
      background: var(--warn-bg);
      color: var(--warn-text);
      margin-bottom: 14px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 0.86rem;
    }

    .cherry-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 10px;
    }

    .cherry-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px;
      min-height: 44px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--bg);
    }

    .cherry-item.is-selected {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .cherry-item input {
      margin-top: 3px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      accent-color: var(--accent);
    }

    .cherry-why {
      margin-top: 6px;
      font-size: 0.81rem;
      color: var(--text-muted);
      border-top: 1px solid var(--border);
      padding-top: 6px;
    }

    .domain-checks {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 8px;
    }

    .domain-chip {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 12px;
      min-height: 44px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--bg);
    }

    .domain-chip.is-checked {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .domain-chip input {
      margin-top: 3px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      accent-color: var(--accent);
    }

    .domain-chip-meta {
      font-size: 0.78rem;
      color: var(--text-muted);
      display: block;
    }

    .group-block {
      padding-top: 16px;
      margin-top: 16px;
      border-top: 1px solid var(--border);
    }

    .group-block:first-of-type {
      padding-top: 0;
      margin-top: 0;
      border-top: 0;
    }

    .group-header {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;
    }

    .group-header h3 {
      margin: 0;
      font-size: 0.96rem;
    }

    .mode-tag {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
      background: var(--surface-muted);
      padding: 2px 8px;
      border-radius: 4px;
    }

    .group-desc {
      margin: 0 0 10px;
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    .option-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .option-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 12px;
      min-height: 44px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface);
    }

    .option-item:hover:not(.is-disabled) {
      border-color: var(--border-strong);
    }

    .option-item.is-selected {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .option-item.is-disabled {
      opacity: 0.6;
      background: var(--surface-muted);
    }

    .option-item input {
      margin-top: 3px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      accent-color: var(--accent);
    }

    .option-body {
      min-width: 0;
      flex: 1;
    }

    .option-top {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px;
    }

    .option-title {
      font-weight: 600;
      font-size: 0.9rem;
    }

    .option-id {
      font-family: var(--font-mono);
      font-size: 0.77rem;
      color: var(--text-muted);
      word-break: break-all;
    }

    .option-tag {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--accent-text);
      background: var(--accent-soft);
      border: 1px solid var(--accent);
      padding: 1px 6px;
      border-radius: 4px;
    }

    .option-desc {
      font-size: 0.84rem;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .option-note {
      font-size: 0.78rem;
      color: var(--warn-text);
      margin-top: 4px;
    }

    .sidebar {
      position: sticky;
      top: 16px;
      min-width: 0;
    }

    .status-box {
      padding: 12px;
      border-radius: var(--radius-sm);
      font-size: 0.85rem;
      margin-bottom: 12px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
    }

    .status-box.is-valid {
      background: var(--ok-bg);
      border-color: var(--ok-border);
      color: var(--ok-text);
    }

    .status-box.is-error {
      background: var(--err-bg);
      border-color: var(--err-border);
      color: var(--err-text);
    }

    .status-box.is-empty {
      background: var(--warn-bg);
      border-color: var(--warn-border);
      color: var(--warn-text);
    }

    .status-list {
      margin: 6px 0 0;
      padding-left: 18px;
    }

    .file-list {
      list-style: none;
      margin: 0 0 12px;
      padding: 0;
      font-family: var(--font-mono);
      font-size: 0.78rem;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .file-list li {
      padding: 4px 8px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 4px;
      word-break: break-all;
    }

    .cmd-box {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 10px;
      font-family: var(--font-mono);
      font-size: 0.77rem;
      white-space: pre-wrap;
      word-break: break-word;
      margin: 0 0 12px;
    }

    .stack-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .action-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .feedback {
      font-size: 0.82rem;
      color: var(--accent-text);
      min-height: 20px;
      margin-top: 8px;
    }

    .hidden {
      display: none !important;
    }

    footer {
      max-width: 1360px;
      margin: 0 auto;
      padding: 16px 20px 32px;
      border-top: 1px solid var(--border);
      color: var(--text-muted);
      font-size: 0.84rem;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
    }

    footer a {
      color: var(--accent-text);
      font-weight: 600;
    }
  </style>
</head>
<body>
  <a href="#main-content" class="skip-link" id="skipLink">Skip to configurator</a>

  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <div class="brand-row">
          <h1 id="brandTitle">specforge Configurator</h1>
          <span class="version-mark">v${payload.version}</span>
        </div>
        <p id="brandSub">${payload.allModules.length} catalog modules (${selectableCount} selectable options), ${payload.presets.length} presets. Configure level, cherry-picks, and compatible modules offline.</p>
      </div>
      <div class="topbar-actions">
        <div class="segmented" role="group" aria-label="Language" id="langSwitch">
          <button type="button" id="langEnBtn" aria-pressed="${payload.defaultLang === "en" ? "true" : "false"}">EN</button>
          <button type="button" id="langIdBtn" aria-pressed="${payload.defaultLang === "id" ? "true" : "false"}">ID</button>
        </div>
        <button type="button" class="btn" id="themeToggle" aria-pressed="false">Dark Mode</button>
        <button type="button" class="btn" id="resetBtn">Reset</button>
      </div>
    </div>
  </header>

  <nav class="section-nav" aria-label="Configurator sections">
    <div class="section-nav-inner" id="sectionNav"></div>
  </nav>

  <main class="workspace" id="main-content">
    <div class="main-col">
      <section class="panel" id="sec-presets" aria-labelledby="h-presets">
        <h2 id="h-presets">1. Quick Presets (Optional)</h2>
        <p class="panel-sub" id="sub-presets">Load a validated L1 to L4 preset, then adjust level, cherry-picks, or modules to match your project.</p>
        <div class="preset-grid" id="presetGrid"></div>
      </section>

      <section class="panel" id="sec-profile" aria-labelledby="h-profile">
        <h2 id="h-profile">2. Discipline, Base Level &amp; Project Profile</h2>
        <p class="panel-sub" id="sub-profile">Choose your discipline and binding Base Level (L1 to L4). Modules above your level stay hidden unless unlocked by a cherry-pick.</p>

        <div class="controls-row">
          <div class="field">
            <label for="disciplineSelect" id="lbl-discipline">Discipline</label>
            <select id="disciplineSelect"></select>
          </div>
          <div class="field">
            <label for="projectNameInput" id="lbl-projectName">Project Name</label>
            <input type="text" id="projectNameInput" value="My Web App" placeholder="Your Project Name" />
          </div>
          <div class="field">
            <label for="projectSummaryInput" id="lbl-projectSummary">Project Summary</label>
            <input type="text" id="projectSummaryInput" value="" placeholder="Short description of what this project does" />
          </div>
        </div>

        <div class="level-grid" id="levelGrid" role="group" aria-label="Base Level"></div>
        <div class="level-summary-box" id="levelSummaryBox"></div>

        <div class="controls-row">
          <div class="field">
            <label for="modeSelect" id="lbl-mode">Architecture Mode</label>
            <select id="modeSelect"></select>
          </div>
          <div class="field" id="exposureField">
            <label for="exposureSelect" id="lbl-exposure">User Exposure Profile (L3+)</label>
            <select id="exposureSelect"></select>
          </div>
          <div class="field">
            <label for="outDirInput" id="lbl-outDir">GUIDE Output Directory</label>
            <input type="text" id="outDirInput" value="docs/guide" />
          </div>
          <div class="field">
            <label for="specDirInput" id="lbl-specDir">SPEC Directory</label>
            <input type="text" id="specDirInput" value="docs/spec" />
          </div>
        </div>
      </section>

      <section class="panel" id="sec-cherry" aria-labelledby="h-cherry">
        <h2 id="h-cherry">3. Cherry-Pick Capabilities (Optional)</h2>
        <p class="panel-sub" id="sub-cherry">Pull specific capabilities from the next level without upgrading your entire project ceremony. Selecting 3 or more from the next level shows a soft upgrade recommendation.</p>
        <div class="warning-banner hidden" id="cherryWarningBanner" role="alert" aria-live="polite"></div>
        <div class="cherry-grid" id="cherryGrid"></div>
      </section>

      <section class="panel" id="sec-domains" aria-labelledby="h-domains">
        <h2 id="h-domains">4. Active Domains &amp; Module Search</h2>
        <p class="panel-sub" id="sub-domains">Core rules and discipline deltas for each checked domain compile automatically. Filter visible options below by keyword.</p>
        <div class="controls-row">
          <div class="field">
            <label for="searchInput" id="lbl-search">Filter modules by keyword</label>
            <input type="search" id="searchInput" placeholder="e.g. nextjs, postgres, sqlc, redis, rls" />
          </div>
        </div>
        <div class="domain-checks" id="domainChecks"></div>
      </section>

      <div id="sectionsContainer"></div>
    </div>

    <aside class="sidebar" aria-label="Configuration summary">
      <section class="panel">
        <h2 id="h-summary">Summary &amp; Export</h2>
        <div id="statusBox" class="status-box" role="status" aria-live="polite"></div>
        <div id="sidebarWarning" class="status-box is-empty hidden" role="status" aria-live="polite"></div>

        <h3 id="h-specFiles">SPEC Output Files</h3>
        <ul class="file-list" id="specFilesList"></ul>

        <h3 id="h-guideFiles">Compiled GUIDE Files</h3>
        <ul class="file-list" id="guideFilesList"></ul>

        <h3 id="h-cliPreview">CLI Command</h3>
        <pre class="cmd-box" id="cliPreview"></pre>

        <div class="stack-actions">
          <button type="button" class="btn btn-primary" id="downloadProfileBtn">Download .playbook/profile.yaml</button>
          <button type="button" class="btn" id="downloadFormBtn">Download PLAYBOOK_FORM.md</button>
          <div class="action-row">
            <button type="button" class="btn" id="copyProfileBtn">Copy profile.yaml</button>
            <button type="button" class="btn" id="copyCliBtn">Copy CLI</button>
          </div>
        </div>
        <div class="feedback" id="actionFeedback" role="status" aria-live="polite"></div>
      </section>
    </aside>
  </main>

  <footer>
    <span id="footerMeta">specforge v${payload.version} (standalone offline configurator)</span>
    <a href="${payload.repoUrl}" target="_blank" rel="noopener noreferrer" id="footerRepoLink">GitHub: Ardiyanto24/specforge</a>
  </footer>

  <script id="catalog-data" type="application/json">${serialized}</script>
  <script>
    (function () {
      const DATA = JSON.parse(document.getElementById("catalog-data").textContent);
      const LEVEL_RANK = { L1: 1, L2: 2, L3: 3, L4: 4 };
      const moduleById = new Map(DATA.allModules.map((m) => [m.id, m]));
      const disciplineById = new Map(DATA.disciplines.map((d) => [d.id, d]));
      const specDomainSet = new Set(DATA.specDomains);

      const UI = {
        en: {
          skipLink: "Skip to configurator",
          brandTitle: "specforge Configurator",
          brandSub: (total, selectable, presets) =>
            total + " catalog modules (" + selectable + " selectable options), " + presets + " presets. Configure level, cherry-picks, and compatible modules offline.",
          darkMode: "Dark Mode",
          lightMode: "Light Mode",
          reset: "Reset",
          navPresets: "Presets",
          navProfile: "Level & Profile",
          navCherry: "Cherry-Picks",
          navDomains: "Domains",
          hPresets: "1. Quick Presets (Optional)",
          subPresets: "Load a validated L1 to L4 preset, then adjust level, cherry-picks, or modules to match your project.",
          hProfile: "2. Discipline, Base Level & Project Profile",
          subProfile: "Choose your discipline and binding Base Level (L1 to L4). Modules above your level stay hidden unless unlocked by a cherry-pick.",
          lblDiscipline: "Discipline",
          lblProjectName: "Project Name",
          lblProjectSummary: "Project Summary",
          phProjectName: "Your Project Name",
          phProjectSummary: "Short description of what this project does",
          lblMode: "Architecture Mode",
          lblExposure: "User Exposure Profile (L3+)",
          lblOutDir: "GUIDE Output Directory",
          lblSpecDir: "SPEC Directory",
          lblIncluded: "Included at this level",
          lblBoundaries: "Hard boundaries",
          hCherry: "3. Cherry-Pick Capabilities (Optional)",
          subCherry: "Pull specific capabilities from the next level without upgrading your entire project ceremony. Selecting 3 or more from the next level shows a soft upgrade recommendation.",
          cherryNone: "All catalog capabilities are already unlocked at L4. No cherry-picks are needed.",
          cherryWhy: "Why this matters:",
          cherryFromTo: (from, base) => "From " + from + " -> " + base,
          cherryWarning: (count, from, base) =>
            "You selected " + count + " cherry-picks from " + from + " while on Base Level " + base + ". Consider upgrading Base Level to " + from + " to avoid patchwork architecture.",
          upgradeBtn: (from) => "Upgrade Base Level to " + from,
          hDomains: "4. Active Domains & Module Search",
          subDomains: "Core rules and discipline deltas for each checked domain compile automatically. Filter visible options below by keyword.",
          lblSearch: "Filter modules by keyword",
          phSearch: "e.g. nextjs, postgres, sqlc, redis, rls",
          pureGuide: "(pure guide)",
          multiSelect: "Select 0 or more",
          singleSelect: "Select 1",
          reqPrefix: "Requires: ",
          autoPrefix: "Auto-includes: ",
          conflictWith: (title) => "Conflicts with " + title,
          missingReq: (modTitle, reqLabel) => modTitle + " requires: " + reqLabel,
          conflictPair: (a, b) => "Conflict between " + a + " and " + b,
          emptyNoDomainsTitle: "No active domains selected",
          emptyNoDomainsBody: "Check at least one domain in section 4 above to view and configure modules.",
          emptySearchTitle: "No matching modules",
          emptySearchBody: "No visible modules at this level match your search keyword. Clear the filter or change level.",
          hSummary: "Summary & Export",
          statusEmpty: "Select at least one domain to compile guides.",
          statusErrors: (n) => "Needs adjustment (" + n + "):",
          statusValid: (domains, mods, lvl) =>
            "Valid configuration (" + lvl + "): " + domains + " active domains, " + mods + " resolved modules (including _core and discipline deltas).",
          hSpecFiles: "SPEC Output Files",
          hGuideFiles: "Compiled GUIDE Files",
          hCliPreview: "CLI Command",
          noSpecFiles: "(pure guide domains only)",
          btnDownloadProfile: "Download .playbook/profile.yaml",
          btnDownloadForm: "Download PLAYBOOK_FORM.md",
          btnCopyProfile: "Copy profile.yaml",
          btnCopyCli: "Copy CLI",
          fbPreset: (id) => "Loaded preset " + id + ".",
          fbReset: "Configuration reset to defaults.",
          fbUpgraded: (lvl) => "Base Level upgraded to " + lvl + ".",
          fbDownloadedProfile: "Downloaded profile.yaml (save to .playbook/profile.yaml).",
          fbDownloadedForm: "Downloaded PLAYBOOK_FORM.md (save to .playbook/PLAYBOOK_FORM.md).",
          fbCopiedProfile: "Copied profile.yaml to clipboard.",
          fbCopiedCli: "Copied CLI command to clipboard.",
          fbCopyFailed: "Clipboard copy unavailable. Copy manually from the preview box.",
          footerMeta: (v) => "specforge v" + v + " (standalone offline configurator)",
          cliEmpty: "# Select at least one domain first.",
          adrNote: "docs/adr/ (required at L4)",
        },
        id: {
          skipLink: "Lompat ke konfigurator",
          brandTitle: "Konfigurator specforge",
          brandSub: (total, selectable, presets) =>
            total + " modul katalog (" + selectable + " opsi pilihan), " + presets + " preset. Atur level, cherry-pick, dan modul kompatibel secara offline.",
          darkMode: "Mode Gelap",
          lightMode: "Mode Terang",
          reset: "Reset",
          navPresets: "Preset",
          navProfile: "Level & Profil",
          navCherry: "Cherry-Pick",
          navDomains: "Domain",
          hPresets: "1. Preset Cepat (Opsional)",
          subPresets: "Muat preset L1 hingga L4 yang tervalidasi, lalu sesuaikan level, cherry-pick, atau modul sesuai kebutuhan proyek Anda.",
          hProfile: "2. Disiplin, Base Level & Profil Proyek",
          subProfile: "Pilih disiplin dan Base Level mengikat (L1 hingga L4). Modul di atas level proyek disembunyikan kecuali dibuka lewat cherry-pick.",
          lblDiscipline: "Disiplin",
          lblProjectName: "Nama Proyek",
          lblProjectSummary: "Ringkasan Proyek",
          phProjectName: "Nama Proyek Anda",
          phProjectSummary: "Penjelasan singkat apa yang dibangun proyek ini",
          lblMode: "Mode Arsitektur",
          lblExposure: "Profil Paparan Pengguna (L3+)",
          lblOutDir: "Folder Output GUIDE",
          lblSpecDir: "Folder SPEC",
          lblIncluded: "Termasuk di level ini",
          lblBoundaries: "Batas tegas (tidak termasuk)",
          hCherry: "3. Kemampuan Cherry-Pick (Opsional)",
          subCherry: "Tarik kemampuan tertentu dari level berikutnya tanpa menaikkan seluruh seremoni proyek. Memilih 3 atau lebih memicu peringatan rekomendasi naik level.",
          cherryNone: "Seluruh kemampuan katalog sudah terbuka di L4. Tidak ada cherry-pick yang diperlukan.",
          cherryWhy: "Mengapa ini penting:",
          cherryFromTo: (from, base) => "Dari " + from + " -> " + base,
          cherryWarning: (count, from, base) =>
            "Anda memilih " + count + " cherry-pick dari " + from + " saat berada di Base Level " + base + ". Pertimbangkan naik ke Base Level " + from + " agar arsitektur tidak tambal-sulam.",
          upgradeBtn: (from) => "Naikkan Base Level ke " + from,
          hDomains: "4. Domain Aktif & Pencarian Modul",
          subDomains: "Aturan _core dan delta disiplin untuk setiap domain aktif dikompilasi otomatis. Saring opsi di bawah dengan kata kunci.",
          lblSearch: "Cari modul berdasarkan kata kunci",
          phSearch: "mis. nextjs, postgres, sqlc, redis, rls",
          pureGuide: "(panduan murni)",
          multiSelect: "Pilih 0 atau lebih",
          singleSelect: "Pilih 1",
          reqPrefix: "Syarat: ",
          autoPrefix: "Otomatis tambah: ",
          conflictWith: (title) => "Konflik dengan " + title,
          missingReq: (modTitle, reqLabel) => modTitle + " membutuhkan: " + reqLabel,
          conflictPair: (a, b) => "Konflik antara " + a + " dan " + b,
          emptyNoDomainsTitle: "Belum ada domain aktif",
          emptyNoDomainsBody: "Centang minimal satu domain pada bagian 4 di atas untuk melihat dan memilih modul.",
          emptySearchTitle: "Tidak ada modul yang cocok",
          emptySearchBody: "Tidak ada modul terlihat di level ini yang cocok dengan kata kunci. Hapus filter atau ubah level.",
          hSummary: "Ringkasan & Ekspor",
          statusEmpty: "Pilih minimal satu domain untuk mengompilasi panduan.",
          statusErrors: (n) => "Perlu penyesuaian (" + n + "):",
          statusValid: (domains, mods, lvl) =>
            "Konfigurasi valid (" + lvl + "): " + domains + " domain aktif, " + mods + " modul terkompilasi (termasuk _core dan delta disiplin).",
          hSpecFiles: "File Output SPEC",
          hGuideFiles: "File GUIDE Terkompilasi",
          hCliPreview: "Perintah CLI",
          noSpecFiles: "(hanya domain panduan murni)",
          btnDownloadProfile: "Unduh .playbook/profile.yaml",
          btnDownloadForm: "Unduh PLAYBOOK_FORM.md",
          btnCopyProfile: "Salin profile.yaml",
          btnCopyCli: "Salin CLI",
          fbPreset: (id) => "Preset " + id + " diterapkan.",
          fbReset: "Konfigurasi direset ke standar.",
          fbUpgraded: (lvl) => "Base Level dinaikkan ke " + lvl + ".",
          fbDownloadedProfile: "profile.yaml diunduh (simpan ke .playbook/profile.yaml).",
          fbDownloadedForm: "PLAYBOOK_FORM.md diunduh (simpan ke .playbook/PLAYBOOK_FORM.md).",
          fbCopiedProfile: "profile.yaml disalin ke clipboard.",
          fbCopiedCli: "Perintah CLI disalin ke clipboard.",
          fbCopyFailed: "Gagal menyalin otomatis. Salin manual dari kotak pratinjau.",
          footerMeta: (v) => "specforge v" + v + " (konfigurator offline mandiri)",
          cliEmpty: "# Pilih minimal satu domain terlebih dulu.",
          adrNote: "docs/adr/ (wajib di L4)",
        },
      };

      const defaultDiscipline = DATA.disciplines[0] ? DATA.disciplines[0].id : "web";

      const state = {
        lang: DATA.defaultLang || "en",
        discipline: defaultDiscipline,
        level: "L2",
        mode: "",
        exposure: "",
        cherryPicks: new Set(),
        preset: null,
        domains: new Set(),
        selected: new Set(),
        projectName: "My Web App",
        summary: "",
        outDir: "docs/guide",
        specDir: "docs/spec",
        search: "",
      };

      const el = {
        skipLink: document.getElementById("skipLink"),
        brandTitle: document.getElementById("brandTitle"),
        brandSub: document.getElementById("brandSub"),
        langEnBtn: document.getElementById("langEnBtn"),
        langIdBtn: document.getElementById("langIdBtn"),
        themeToggle: document.getElementById("themeToggle"),
        resetBtn: document.getElementById("resetBtn"),
        sectionNav: document.getElementById("sectionNav"),
        hPresets: document.getElementById("h-presets"),
        subPresets: document.getElementById("sub-presets"),
        presetGrid: document.getElementById("presetGrid"),
        hProfile: document.getElementById("h-profile"),
        subProfile: document.getElementById("sub-profile"),
        lblDiscipline: document.getElementById("lbl-discipline"),
        disciplineSelect: document.getElementById("disciplineSelect"),
        lblProjectName: document.getElementById("lbl-projectName"),
        projectNameInput: document.getElementById("projectNameInput"),
        lblProjectSummary: document.getElementById("lbl-projectSummary"),
        projectSummaryInput: document.getElementById("projectSummaryInput"),
        levelGrid: document.getElementById("levelGrid"),
        levelSummaryBox: document.getElementById("levelSummaryBox"),
        lblMode: document.getElementById("lbl-mode"),
        modeSelect: document.getElementById("modeSelect"),
        exposureField: document.getElementById("exposureField"),
        lblExposure: document.getElementById("lbl-exposure"),
        exposureSelect: document.getElementById("exposureSelect"),
        lblOutDir: document.getElementById("lbl-outDir"),
        outDirInput: document.getElementById("outDirInput"),
        lblSpecDir: document.getElementById("lbl-specDir"),
        specDirInput: document.getElementById("specDirInput"),
        hCherry: document.getElementById("h-cherry"),
        subCherry: document.getElementById("sub-cherry"),
        cherryWarningBanner: document.getElementById("cherryWarningBanner"),
        cherryGrid: document.getElementById("cherryGrid"),
        hDomains: document.getElementById("h-domains"),
        subDomains: document.getElementById("sub-domains"),
        lblSearch: document.getElementById("lbl-search"),
        searchInput: document.getElementById("searchInput"),
        domainChecks: document.getElementById("domainChecks"),
        sectionsContainer: document.getElementById("sectionsContainer"),
        hSummary: document.getElementById("h-summary"),
        statusBox: document.getElementById("statusBox"),
        sidebarWarning: document.getElementById("sidebarWarning"),
        hSpecFiles: document.getElementById("h-specFiles"),
        specFilesList: document.getElementById("specFilesList"),
        hGuideFiles: document.getElementById("h-guideFiles"),
        guideFilesList: document.getElementById("guideFilesList"),
        hCliPreview: document.getElementById("h-cliPreview"),
        cliPreview: document.getElementById("cliPreview"),
        downloadProfileBtn: document.getElementById("downloadProfileBtn"),
        downloadFormBtn: document.getElementById("downloadFormBtn"),
        copyProfileBtn: document.getElementById("copyProfileBtn"),
        copyCliBtn: document.getElementById("copyCliBtn"),
        actionFeedback: document.getElementById("actionFeedback"),
        footerMeta: document.getElementById("footerMeta"),
      };

      function t(obj) {
        if (!obj) return "";
        if (typeof obj === "string") return obj;
        return obj[state.lang] || obj.en || "";
      }

      function ui() {
        return UI[state.lang] || UI.en;
      }

      function maxLvl(a, b) {
        return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
      }

      function inLevelRange(level, minL, maxL) {
        const r = LEVEL_RANK[level];
        return r >= LEVEL_RANK[minL] && r <= LEVEL_RANK[maxL || "L4"];
      }

      function normalizeDir(raw, fallback) {
        const cleaned = (raw || "").replace(/\\\\/g, "/").replace(/^\\.\\//, "").replace(/\\/+$/, "");
        return cleaned.length > 0 ? cleaned : fallback;
      }

      function getCurrentDiscipline() {
        return disciplineById.get(state.discipline) || DATA.disciplines[0];
      }

      function formatReq(ref) {
        const found = DATA.capabilityLabels[ref];
        return found ? t(found) : ref;
      }

      function applyLevelDefaults(level, preserveSelected) {
        const disc = getCurrentDiscipline();
        if (!disc) return;
        const lvlDef = disc.levels[level];
        state.level = level;

        const validModes = disc.modes.filter((m) => inLevelRange(level, m.min_level, m.max_level));
        if (!validModes.some((m) => m.id === state.mode)) {
          state.mode = lvlDef.default_mode || (validModes[0] ? validModes[0].id : "");
        }

        const validExposures = disc.exposures.filter((e) => LEVEL_RANK[level] >= LEVEL_RANK[e.min_level]);
        if (validExposures.length === 0) {
          state.exposure = "";
        } else if (!validExposures.some((e) => e.id === state.exposure)) {
          state.exposure = lvlDef.default_exposure || validExposures[0].id;
        }

        const allowedCpIds = new Set(
          disc.capabilities
            .filter((cp) => cp.allowed_base_levels.includes(level))
            .map((cp) => cp.id),
        );
        for (const cpId of Array.from(state.cherryPicks)) {
          if (!allowedCpIds.has(cpId)) state.cherryPicks.delete(cpId);
        }

        const modeDef = disc.modes.find((m) => m.id === state.mode);
        const nextDomains = new Set(lvlDef.active_domains);
        if (modeDef && modeDef.domains && modeDef.domains.length > 0) {
          for (const d of modeDef.domains) nextDomains.add(d);
        } else {
          for (const d of lvlDef.conditional_domains) nextDomains.add(d);
        }
        state.domains = nextDomains;

        if (!preserveSelected) {
          pruneInvisibleSelections();
        }
      }

      function getCherryPickContext() {
        const disc = getCurrentDiscipline();
        const unlockedDomains = new Set();
        const unlockedDomainLevels = new Map();
        const unlockedModuleLevels = new Map();
        const unlockedSpecFiles = new Set();
        const autoSelectedModules = new Set();
        const activeBundles = [];
        const byFromLevel = new Map();

        if (disc) {
          for (const cpId of state.cherryPicks) {
            const bundle = disc.capabilities.find((c) => c.id === cpId);
            if (!bundle || !bundle.allowed_base_levels.includes(state.level)) continue;
            activeBundles.push(bundle);
            const arr = byFromLevel.get(bundle.from_level) || [];
            arr.push(bundle.id);
            byFromLevel.set(bundle.from_level, arr);

            for (const d of bundle.unlock_domains) {
              unlockedDomains.add(d);
              const prev = unlockedDomainLevels.get(d);
              unlockedDomainLevels.set(d, prev ? maxLvl(prev, bundle.from_level) : bundle.from_level);
            }
            for (const sf of bundle.unlock_spec_files) unlockedSpecFiles.add(sf);
            for (const mId of [...bundle.unlock_modules, ...bundle.auto_select_modules]) {
              const prev = unlockedModuleLevels.get(mId);
              unlockedModuleLevels.set(mId, prev ? maxLvl(prev, bundle.from_level) : bundle.from_level);
            }
            for (const mId of bundle.auto_select_modules) autoSelectedModules.add(mId);
          }
        }

        const threshold = disc ? disc.warningThreshold : 3;
        const warnings = [];
        for (const [fromLevel, ids] of byFromLevel.entries()) {
          if (ids.length >= threshold) {
            warnings.push({
              count: ids.length,
              fromLevel,
              baseLevel: state.level,
              ids,
              message: ui().cherryWarning(ids.length, fromLevel, state.level),
            });
          }
        }

        return {
          activeBundles,
          unlockedDomains,
          unlockedDomainLevels,
          unlockedModuleLevels,
          unlockedSpecFiles,
          autoSelectedModules,
          warnings,
        };
      }

      function isModuleApplicableToDiscipline(mod) {
        return mod.disciplines.includes("shared") || mod.disciplines.includes(state.discipline);
      }

      function getEffectiveLevel(mod, cp) {
        let eff = state.level;
        if (mod.domain !== "bridge") {
          const domElev = cp.unlockedDomainLevels.get(mod.domain);
          if (domElev) eff = maxLvl(eff, domElev);
        }
        const modElev = cp.unlockedModuleLevels.get(mod.id);
        if (modElev) eff = maxLvl(eff, modElev);
        return eff;
      }

      function isModuleVisible(mod, cp) {
        if (!isModuleApplicableToDiscipline(mod)) return false;
        const eff = getEffectiveLevel(mod, cp);
        return inLevelRange(eff, mod.min_level, mod.max_level);
      }

      function pruneInvisibleSelections() {
        const cp = getCherryPickContext();
        for (const d of Array.from(state.domains)) {
          const core = moduleById.get(d + "/_core");
          if (core && !isModuleVisible(core, cp)) {
            state.domains.delete(d);
          }
        }
        for (const id of Array.from(state.selected)) {
          const mod = moduleById.get(id);
          if (!mod || !isModuleVisible(mod, cp)) {
            state.selected.delete(id);
          }
        }
      }

      function resolveCurrent() {
        const cp = getCherryPickContext();
        const activeDomainSet = new Set([...state.domains, ...cp.unlockedDomains]);
        const activeDomains = DATA.domains.filter((d) => activeDomainSet.has(d));
        const resolvedMap = new Map();
        const errors = [];

        function isDomActive(mod) {
          return mod.domain === "bridge" || activeDomainSet.has(mod.domain);
        }

        for (const id of state.selected) {
          const mod = moduleById.get(id);
          if (!mod || !isDomActive(mod) || !isModuleVisible(mod, cp)) continue;
          resolvedMap.set(id, mod);
        }

        for (const d of activeDomains) {
          const core = moduleById.get(d + "/_core");
          if (core && isModuleVisible(core, cp)) resolvedMap.set(core.id, core);
          const delta = moduleById.get(d + "/discipline/" + state.discipline);
          if (delta && isModuleVisible(delta, cp)) resolvedMap.set(delta.id, delta);
        }

        for (const id of cp.autoSelectedModules) {
          const mod = moduleById.get(id);
          if (mod && isDomActive(mod) && isModuleVisible(mod, cp)) {
            resolvedMap.set(id, mod);
          }
        }

        for (let pass = 0; pass < 8; pass++) {
          let added = false;
          for (const mod of Array.from(resolvedMap.values())) {
            for (const incId of mod.auto_include) {
              const incMod = moduleById.get(incId);
              if (incMod && isDomActive(incMod) && isModuleApplicableToDiscipline(incMod) && !resolvedMap.has(incId)) {
                resolvedMap.set(incId, incMod);
                added = true;
              }
            }
          }
          if (!added) break;
        }

        const hasBridge = Array.from(resolvedMap.values()).some((m) => m.domain === "bridge");
        if (hasBridge) {
          const bCore = moduleById.get("bridges/conventions/_core");
          if (bCore) resolvedMap.set(bCore.id, bCore);
        }

        const resolved = Array.from(resolvedMap.values());
        const tokens = new Set();
        for (const m of resolved) {
          tokens.add(m.id);
          for (const cap of m.provides) tokens.add(cap);
        }

        for (const m of resolved) {
          for (const req of m.requires) {
            if (!tokens.has(req)) {
              errors.push(ui().missingReq(m.title, formatReq(req)));
            }
          }
        }

        const reported = new Set();
        for (let i = 0; i < resolved.length; i++) {
          const a = resolved[i];
          const aTokens = new Set([a.id, ...a.provides]);
          for (let j = i + 1; j < resolved.length; j++) {
            const b = resolved[j];
            const bTokens = new Set([b.id, ...b.provides]);
            if (a.conflicts.some((c) => bTokens.has(c)) || b.conflicts.some((c) => aTokens.has(c))) {
              const key = [a.id, b.id].sort().join("|");
              if (!reported.has(key)) {
                reported.add(key);
                errors.push(ui().conflictPair(a.title, b.title));
              }
            }
          }
        }

        return { cp, activeDomains, activeDomainSet, resolved, resolvedMap, tokens, errors };
      }

      function checkOptionConflict(mod, res) {
        if (state.selected.has(mod.id)) return null;
        for (const existing of res.resolved) {
          if (existing.id === mod.id) continue;
          if (existing.domain === mod.domain && existing.group === mod.group) continue;
          const eTokens = new Set([existing.id, ...existing.provides]);
          const mTokens = new Set([mod.id, ...mod.provides]);
          if (mod.conflicts.some((c) => eTokens.has(c)) || existing.conflicts.some((c) => mTokens.has(c))) {
            return ui().conflictWith(existing.title);
          }
        }
        return null;
      }

      function computeSpecFiles(res) {
        const disc = getCurrentDiscipline();
        if (!disc || res.activeDomains.length === 0) return [];
        const files = [];
        const seen = new Set();
        function addFile(name) {
          if (!seen.has(name)) {
            seen.add(name);
            files.push(name);
          }
        }

        if (state.level === "L1") {
          addFile("PROJECT_BRIEF.md");
        } else if (state.level === "L2") {
          addFile("PROJECT_SPEC.md");
        } else {
          addFile("PROJECT_SPEC.md");
          addFile("FEATURE_SPEC.md");
          for (const d of res.activeDomains) {
            if (specDomainSet.has(d)) addFile(DATA.domainSpecFiles[d]);
          }
        }

        for (const sf of res.cp.unlockedSpecFiles) addFile(sf);
        return files;
      }

      function quoteYaml(val) {
        const escaped = String(val || "").replace(/\\\\/g, "\\\\\\\\").replace(/"/g, '\\\\"');
        return '"' + escaped + '"';
      }

      function buildProfileYaml() {
        const outDir = normalizeDir(state.outDir, "docs/guide");
        const specDir = normalizeDir(state.specDir, "docs/spec");
        const projectName = (state.projectName || "").trim() || "My Web App";
        const cherryList = Array.from(state.cherryPicks).sort();
        const lines = [
          "schema_version: 1",
          "lang: " + state.lang,
          "project_name: " + quoteYaml(projectName),
          "summary: " + quoteYaml((state.summary || "").trim()),
          "disciplines:",
          "  " + state.discipline + ":",
          "    level: " + state.level,
        ];
        if (state.mode) lines.push("    mode: " + state.mode);
        if (state.exposure) lines.push("    exposure: " + state.exposure);
        if (cherryList.length === 0) {
          lines.push("    cherry_picks: []");
        } else {
          lines.push("    cherry_picks:");
          for (const cpId of cherryList) lines.push("      - " + cpId);
        }
        lines.push("out_dir: " + outDir, "spec_dir: " + specDir, "");
        return lines.join("\\n");
      }

      function buildMarkdownForm(res) {
        const outDir = normalizeDir(state.outDir, "docs/guide");
        const specDir = normalizeDir(state.specDir, "docs/spec");
        const cherryList = Array.from(state.cherryPicks).sort();
        const isId = state.lang === "id";
        const lines = [
          "<!-- specforge-form:md | catalog v" + DATA.version + " | lang: " + state.lang + " -->",
          "",
          isId ? "# Formulir Pemilihan Modul Playbook (\`specforge\`)" : "# Playbook Module Selection Form (\`specforge\`)",
          "",
          isId ? "## Pengaturan Proyek" : "## Project Settings",
          "",
          "- lang: \`" + state.lang + "\`",
          "- out_dir: \`" + outDir + "\`",
          "- spec_dir: \`" + specDir + "\`",
          "- preset: \`" + (state.preset || "") + "\`",
          "- discipline: \`" + state.discipline + "\`",
          "- level: \`" + state.level + "\`",
          "- mode: \`" + (state.mode || "") + "\`",
          "- exposure: \`" + (state.exposure || "") + "\`",
          "- cherry_picks: \`" + cherryList.join(", ") + "\`",
          "",
          isId ? "## Domain Aktif" : "## Active Domains",
          "",
        ];

        for (const d of DATA.domains) {
          const mark = res.activeDomainSet.has(d) ? "x" : " ";
          lines.push("- [" + mark + "] \`" + d + "\` **" + t(DATA.domainMeta[d].label) + "**");
        }

        let secNum = 1;
        for (const sec of DATA.sections) {
          if (sec.domain !== "bridge" && !res.activeDomainSet.has(sec.domain)) continue;
          const visibleGroups = sec.groups
            .map((g) => ({ group: g, mods: g.modules.filter((m) => isModuleVisible(m, res.cp)) }))
            .filter((entry) => entry.mods.length > 0);
          if (visibleGroups.length === 0) continue;

          lines.push("", "## " + secNum + ". " + t(sec.label));
          secNum += 1;
          for (const { group, mods } of visibleGroups) {
            lines.push("", "### " + t(group.title));
            for (const m of mods) {
              const mark = state.selected.has(m.id) ? "x" : " ";
              lines.push("- [" + mark + "] \`" + m.id + "\` **" + m.title + "**: " + m.description);
            }
          }
        }
        lines.push("");
        return lines.join("\\n");
      }

      function buildCliCommand(res) {
        const outDir = normalizeDir(state.outDir, "docs/guide");
        const specDir = normalizeDir(state.specDir, "docs/spec");
        const langFlag = state.lang !== "en" ? " --lang " + state.lang : "";

        if (res.activeDomains.length === 0) {
          return ui().cliEmpty;
        }

        if (state.preset) {
          const parts = [DATA.cliPrefix + " init --preset " + state.preset];
          if (outDir !== "docs/guide") parts.push("--out " + outDir);
          if (specDir !== "docs/spec") parts.push("--spec-dir " + specDir);
          if (langFlag) parts.push(langFlag.trim());
          parts.push("--yes");
          return parts.join(" ");
        }

        const activeMods = Array.from(state.selected).filter((id) => {
          const m = moduleById.get(id);
          return m && (m.domain === "bridge" || res.activeDomainSet.has(m.domain)) && isModuleVisible(m, res.cp);
        });
        const cherryList = Array.from(state.cherryPicks).sort();

        const parts = [
          DATA.cliPrefix + " init",
          "--discipline " + state.discipline,
          "--level " + state.level,
        ];
        if (state.mode) parts.push("--mode " + state.mode);
        if (state.exposure) parts.push("--exposure " + state.exposure);
        for (const cpId of cherryList) parts.push("--cherry-pick " + cpId);
        parts.push("--domains " + res.activeDomains.join(","));
        if (activeMods.length > 0) parts.push("--modules " + activeMods.join(","));
        if (outDir !== "docs/guide") parts.push("--out " + outDir);
        if (specDir !== "docs/spec") parts.push("--spec-dir " + specDir);
        if (langFlag) parts.push(langFlag.trim());
        parts.push("--yes");
        return parts.join(" ");
      }

      function triggerDownload(filename, content, mime) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }

      function setFeedback(text) {
        el.actionFeedback.textContent = text;
      }

      function renderStaticChrome() {
        const copy = ui();
        document.documentElement.lang = state.lang;
        el.skipLink.textContent = copy.skipLink;
        el.brandTitle.textContent = copy.brandTitle;
        el.brandSub.textContent = copy.brandSub(DATA.allModules.length, ${selectableCount}, DATA.presets.length);
        el.langEnBtn.setAttribute("aria-pressed", state.lang === "en" ? "true" : "false");
        el.langIdBtn.setAttribute("aria-pressed", state.lang === "id" ? "true" : "false");
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        el.themeToggle.textContent = isDark ? copy.lightMode : copy.darkMode;
        el.resetBtn.textContent = copy.reset;
        el.hPresets.textContent = copy.hPresets;
        el.subPresets.textContent = copy.subPresets;
        el.hProfile.textContent = copy.hProfile;
        el.subProfile.textContent = copy.subProfile;
        el.lblDiscipline.textContent = copy.lblDiscipline;
        el.lblProjectName.textContent = copy.lblProjectName;
        el.lblProjectSummary.textContent = copy.lblProjectSummary;
        el.projectNameInput.placeholder = copy.phProjectName;
        el.projectSummaryInput.placeholder = copy.phProjectSummary;
        el.lblMode.textContent = copy.lblMode;
        el.lblExposure.textContent = copy.lblExposure;
        el.lblOutDir.textContent = copy.lblOutDir;
        el.lblSpecDir.textContent = copy.lblSpecDir;
        el.hCherry.textContent = copy.hCherry;
        el.subCherry.textContent = copy.subCherry;
        el.hDomains.textContent = copy.hDomains;
        el.subDomains.textContent = copy.subDomains;
        el.lblSearch.textContent = copy.lblSearch;
        el.searchInput.placeholder = copy.phSearch;
        el.hSummary.textContent = copy.hSummary;
        el.hSpecFiles.textContent = copy.hSpecFiles;
        el.hGuideFiles.textContent = copy.hGuideFiles;
        el.hCliPreview.textContent = copy.hCliPreview;
        el.downloadProfileBtn.textContent = copy.btnDownloadProfile;
        el.downloadFormBtn.textContent = copy.btnDownloadForm;
        el.copyProfileBtn.textContent = copy.btnCopyProfile;
        el.copyCliBtn.textContent = copy.btnCopyCli;
        el.footerMeta.textContent = copy.footerMeta(DATA.version);
      }

      function renderNav(res) {
        const copy = ui();
        el.sectionNav.innerHTML = "";
        const fixedLinks = [
          ["#sec-presets", copy.navPresets],
          ["#sec-profile", copy.navProfile],
          ["#sec-cherry", copy.navCherry],
          ["#sec-domains", copy.navDomains],
        ];
        for (const [href, label] of fixedLinks) {
          const a = document.createElement("a");
          a.className = "nav-link";
          a.href = href;
          a.textContent = label;
          el.sectionNav.appendChild(a);
        }
        for (const sec of DATA.sections) {
          if (sec.domain !== "bridge" && !res.activeDomainSet.has(sec.domain)) continue;
          const hasVisible = sec.groups.some((g) => g.modules.some((m) => isModuleVisible(m, res.cp)));
          if (!hasVisible) continue;
          const a = document.createElement("a");
          a.className = "nav-link";
          a.href = "#sec-" + sec.domain;
          a.textContent = t(sec.label);
          el.sectionNav.appendChild(a);
        }
      }

      function renderPresets() {
        el.presetGrid.innerHTML = "";
        const filtered = DATA.presets.filter((p) => p.discipline === state.discipline);
        for (const p of filtered) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "preset-btn";
          btn.setAttribute("aria-pressed", state.preset === p.id ? "true" : "false");

          const top = document.createElement("div");
          top.className = "preset-top";
          const title = document.createElement("span");
          title.className = "preset-title";
          title.textContent = t(p.title);
          const lvl = document.createElement("span");
          lvl.className = "level-tag";
          lvl.textContent = p.level;
          top.appendChild(title);
          top.appendChild(lvl);

          const idEl = document.createElement("span");
          idEl.className = "preset-id";
          idEl.textContent = p.id;

          const desc = document.createElement("span");
          desc.className = "preset-desc";
          desc.textContent = t(p.description);

          btn.appendChild(top);
          btn.appendChild(idEl);
          btn.appendChild(desc);

          btn.addEventListener("click", () => {
            state.preset = p.id;
            state.discipline = p.discipline;
            state.level = p.level;
            state.mode = p.mode || "";
            state.exposure = p.exposure || "";
            state.cherryPicks = new Set(p.cherry_picks || []);
            state.domains = new Set(p.domains);
            state.selected = new Set(p.modules);
            setFeedback(ui().fbPreset(p.id));
            renderAll();
          });
          el.presetGrid.appendChild(btn);
        }
      }

      function renderProfileControls() {
        const disc = getCurrentDiscipline();
        if (!disc) return;

        el.disciplineSelect.innerHTML = "";
        for (const d of DATA.disciplines) {
          const opt = document.createElement("option");
          opt.value = d.id;
          opt.textContent = t(d.name) + " (" + d.id + ")";
          if (d.id === state.discipline) opt.selected = true;
          el.disciplineSelect.appendChild(opt);
        }

        el.levelGrid.innerHTML = "";
        for (const lvl of DATA.levels) {
          const def = disc.levels[lvl];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "level-card";
          btn.setAttribute("aria-pressed", state.level === lvl ? "true" : "false");

          const head = document.createElement("div");
          head.className = "level-card-head";
          const badge = document.createElement("span");
          badge.className = "level-tag";
          badge.textContent = lvl;
          const label = document.createElement("span");
          label.textContent = t(def.title);
          head.appendChild(badge);
          head.appendChild(label);

          const summary = document.createElement("span");
          summary.className = "preset-desc";
          summary.textContent = t(def.summary);

          btn.appendChild(head);
          btn.appendChild(summary);

          btn.addEventListener("click", () => {
            state.preset = null;
            applyLevelDefaults(lvl, false);
            renderAll();
          });
          el.levelGrid.appendChild(btn);
        }

        const activeDef = disc.levels[state.level];
        const copy = ui();
        el.levelSummaryBox.innerHTML = "";
        const headStrong = document.createElement("strong");
        headStrong.textContent = state.level + ": " + t(activeDef.title);
        el.levelSummaryBox.appendChild(headStrong);

        const cols = document.createElement("div");
        cols.className = "level-summary-cols";

        const incCol = document.createElement("div");
        const incTitle = document.createElement("div");
        incTitle.innerHTML = "<strong>" + copy.lblIncluded + "</strong>";
        const incUl = document.createElement("ul");
        for (const item of activeDef.included[state.lang] || activeDef.included.en) {
          const li = document.createElement("li");
          li.textContent = item;
          incUl.appendChild(li);
        }
        incCol.appendChild(incTitle);
        incCol.appendChild(incUl);

        const boundCol = document.createElement("div");
        const boundTitle = document.createElement("div");
        boundTitle.innerHTML = "<strong>" + copy.lblBoundaries + "</strong>";
        const boundUl = document.createElement("ul");
        for (const item of activeDef.hard_boundaries[state.lang] || activeDef.hard_boundaries.en) {
          const li = document.createElement("li");
          li.textContent = item;
          boundUl.appendChild(li);
        }
        boundCol.appendChild(boundTitle);
        boundCol.appendChild(boundUl);

        cols.appendChild(incCol);
        cols.appendChild(boundCol);
        el.levelSummaryBox.appendChild(cols);

        const validModes = disc.modes.filter((m) => inLevelRange(state.level, m.min_level, m.max_level));
        el.modeSelect.innerHTML = "";
        for (const m of validModes) {
          const opt = document.createElement("option");
          opt.value = m.id;
          opt.textContent = t(m.label);
          if (m.id === state.mode) opt.selected = true;
          el.modeSelect.appendChild(opt);
        }

        const validExposures = disc.exposures.filter((e) => LEVEL_RANK[state.level] >= LEVEL_RANK[e.min_level]);
        if (validExposures.length === 0) {
          el.exposureField.classList.add("hidden");
        } else {
          el.exposureField.classList.remove("hidden");
          el.exposureSelect.innerHTML = "";
          for (const e of validExposures) {
            const opt = document.createElement("option");
            opt.value = e.id;
            opt.textContent = t(e.label);
            if (e.id === state.exposure) opt.selected = true;
            el.exposureSelect.appendChild(opt);
          }
        }
      }

      function renderCherryPicks(res) {
        const disc = getCurrentDiscipline();
        const copy = ui();
        el.cherryGrid.innerHTML = "";

        if (res.cp.warnings.length > 0) {
          const firstWarn = res.cp.warnings[0];
          el.cherryWarningBanner.classList.remove("hidden");
          el.cherryWarningBanner.innerHTML = "";
          const span = document.createElement("span");
          span.textContent = firstWarn.message;
          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "btn btn-warn";
          upBtn.textContent = copy.upgradeBtn(firstWarn.fromLevel);
          upBtn.addEventListener("click", () => {
            state.preset = null;
            applyLevelDefaults(firstWarn.fromLevel, true);
            setFeedback(ui().fbUpgraded(firstWarn.fromLevel));
            renderAll();
          });
          el.cherryWarningBanner.appendChild(span);
          el.cherryWarningBanner.appendChild(upBtn);
        } else {
          el.cherryWarningBanner.classList.add("hidden");
          el.cherryWarningBanner.innerHTML = "";
        }

        const available = disc
          ? disc.capabilities.filter((cp) => cp.allowed_base_levels.includes(state.level))
          : [];

        if (available.length === 0) {
          const p = document.createElement("p");
          p.className = "panel-sub";
          p.textContent = copy.cherryNone;
          el.cherryGrid.appendChild(p);
          return;
        }

        for (const cp of available) {
          const checked = state.cherryPicks.has(cp.id);
          const label = document.createElement("label");
          label.className = "cherry-item" + (checked ? " is-selected" : "");
          const inputId = "cp-" + cp.id;
          label.setAttribute("for", inputId);

          const input = document.createElement("input");
          input.type = "checkbox";
          input.id = inputId;
          input.checked = checked;
          input.addEventListener("change", () => {
            state.preset = null;
            if (input.checked) {
              state.cherryPicks.add(cp.id);
              for (const mId of cp.auto_select_modules) state.selected.add(mId);
            } else {
              state.cherryPicks.delete(cp.id);
              pruneInvisibleSelections();
            }
            renderAll();
          });

          const body = document.createElement("div");
          body.className = "option-body";

          const top = document.createElement("div");
          top.className = "option-top";
          const title = document.createElement("span");
          title.className = "option-title";
          title.textContent = t(cp.title);
          const tag = document.createElement("span");
          tag.className = "option-tag";
          tag.textContent = copy.cherryFromTo(cp.from_level, state.level);
          top.appendChild(title);
          top.appendChild(tag);

          const desc = document.createElement("div");
          desc.className = "option-desc";
          desc.textContent = t(cp.description);

          const why = document.createElement("div");
          why.className = "cherry-why";
          why.textContent = copy.cherryWhy + " " + t(cp.why_it_matters);

          body.appendChild(top);
          body.appendChild(desc);
          body.appendChild(why);

          label.appendChild(input);
          label.appendChild(body);
          el.cherryGrid.appendChild(label);
        }
      }

      function renderDomainChecks(res) {
        const copy = ui();
        el.domainChecks.innerHTML = "";

        for (const d of DATA.domains) {
          const core = moduleById.get(d + "/_core");
          if (core && !isModuleVisible(core, res.cp)) continue;

          const meta = DATA.domainMeta[d];
          const isLockedByCp = res.cp.unlockedDomains.has(d);
          const checked = res.activeDomainSet.has(d);

          const label = document.createElement("label");
          label.className = "domain-chip" + (checked ? " is-checked" : "");
          label.setAttribute("for", "dom-" + d);

          const input = document.createElement("input");
          input.type = "checkbox";
          input.id = "dom-" + d;
          input.checked = checked;
          input.disabled = isLockedByCp;
          input.addEventListener("change", () => {
            state.preset = null;
            if (input.checked) state.domains.add(d);
            else state.domains.delete(d);
            renderAll();
          });

          const wrap = document.createElement("span");
          const strong = document.createElement("strong");
          strong.textContent = t(meta.label);
          const sub = document.createElement("span");
          sub.className = "domain-chip-meta";
          sub.textContent = meta.specFile ? meta.guideFile + " + " + meta.specFile : meta.guideFile + " " + copy.pureGuide;
          wrap.appendChild(strong);
          wrap.appendChild(sub);

          label.appendChild(input);
          label.appendChild(wrap);
          el.domainChecks.appendChild(label);
        }
      }

      function renderSections(res) {
        const copy = ui();
        el.sectionsContainer.innerHTML = "";
        const q = state.search.trim().toLowerCase();
        let visibleSections = 0;

        for (const sec of DATA.sections) {
          if (sec.domain !== "bridge" && !res.activeDomainSet.has(sec.domain)) continue;

          const sectionEl = document.createElement("section");
          sectionEl.className = "panel";
          sectionEl.id = "sec-" + sec.domain;

          const h2 = document.createElement("h2");
          h2.textContent = sec.index + ". " + t(sec.label);
          const sub = document.createElement("p");
          sub.className = "panel-sub";
          sub.textContent = t(sec.description);
          sectionEl.appendChild(h2);
          sectionEl.appendChild(sub);

          let renderedGroups = 0;
          for (const grp of sec.groups) {
            const matchingMods = grp.modules.filter((m) => {
              if (!isModuleVisible(m, res.cp)) return false;
              if (!q) return true;
              const hay = (m.id + " " + m.title + " " + m.description + " " + t(grp.title)).toLowerCase();
              return hay.includes(q);
            });
            if (matchingMods.length === 0) continue;

            renderedGroups += 1;
            const grpEl = document.createElement("div");
            grpEl.className = "group-block";

            const gh = document.createElement("div");
            gh.className = "group-header";
            const h3 = document.createElement("h3");
            h3.textContent = t(grp.title);
            const tag = document.createElement("span");
            tag.className = "mode-tag";
            tag.textContent = grp.multiple ? copy.multiSelect : copy.singleSelect;
            gh.appendChild(h3);
            gh.appendChild(tag);

            const gd = document.createElement("p");
            gd.className = "group-desc";
            gd.textContent = t(grp.description);

            const list = document.createElement("div");
            list.className = "option-list";

            for (const m of matchingMods) {
              const isSelected = state.selected.has(m.id);
              const conflictReason = checkOptionConflict(m, res);
              const isCherryPicked = LEVEL_RANK[m.min_level] > LEVEL_RANK[state.level];

              const item = document.createElement("label");
              item.className =
                "option-item" + (isSelected ? " is-selected" : "") + (conflictReason ? " is-disabled" : "");
              const inputId = "opt-" + m.id.replace(/[^a-z0-9]/gi, "_");
              item.setAttribute("for", inputId);

              const input = document.createElement("input");
              input.type = grp.multiple ? "checkbox" : "radio";
              input.name = "grp-" + grp.key;
              input.id = inputId;
              input.checked = isSelected;
              input.disabled = Boolean(conflictReason);
              input.addEventListener("change", () => {
                state.preset = null;
                if (grp.multiple) {
                  if (input.checked) state.selected.add(m.id);
                  else state.selected.delete(m.id);
                } else {
                  for (const sibling of grp.modules) state.selected.delete(sibling.id);
                  if (input.checked) state.selected.add(m.id);
                }
                renderAll();
              });

              const body = document.createElement("div");
              body.className = "option-body";

              const top = document.createElement("div");
              top.className = "option-top";
              const titleSpan = document.createElement("span");
              titleSpan.className = "option-title";
              titleSpan.textContent = m.title;
              const idSpan = document.createElement("span");
              idSpan.className = "option-id";
              idSpan.textContent = m.id;
              top.appendChild(titleSpan);
              top.appendChild(idSpan);
              if (isCherryPicked) {
                const cpTag = document.createElement("span");
                cpTag.className = "option-tag";
                cpTag.textContent = "Cherry-pick " + m.min_level;
                top.appendChild(cpTag);
              }

              const desc = document.createElement("div");
              desc.className = "option-desc";
              desc.textContent = m.description;
              body.appendChild(top);
              body.appendChild(desc);

              const notes = [];
              if (conflictReason) notes.push(conflictReason);
              if (m.requires.length > 0) notes.push(copy.reqPrefix + m.requires.map(formatReq).join(", "));
              if (m.auto_include.length > 0) notes.push(copy.autoPrefix + m.auto_include.join(", "));
              if (notes.length > 0) {
                const noteDiv = document.createElement("div");
                noteDiv.className = "option-note";
                noteDiv.textContent = notes.join(" | ");
                body.appendChild(noteDiv);
              }

              item.appendChild(input);
              item.appendChild(body);
              list.appendChild(item);
            }

            grpEl.appendChild(gh);
            grpEl.appendChild(gd);
            grpEl.appendChild(list);
            sectionEl.appendChild(grpEl);
          }

          if (renderedGroups > 0) {
            el.sectionsContainer.appendChild(sectionEl);
            visibleSections += 1;
          }
        }

        if (visibleSections === 0) {
          const empty = document.createElement("section");
          empty.className = "panel";
          const h2 = document.createElement("h2");
          const p = document.createElement("p");
          p.className = "panel-sub";
          if (res.activeDomains.length === 0) {
            h2.textContent = copy.emptyNoDomainsTitle;
            p.textContent = copy.emptyNoDomainsBody;
          } else {
            h2.textContent = copy.emptySearchTitle;
            p.textContent = copy.emptySearchBody;
          }
          empty.appendChild(h2);
          empty.appendChild(p);
          el.sectionsContainer.appendChild(empty);
        }
      }

      function renderSummary(res) {
        const copy = ui();
        const outDir = normalizeDir(state.outDir, "docs/guide");
        const specDir = normalizeDir(state.specDir, "docs/spec");

        if (res.activeDomains.length === 0) {
          el.statusBox.className = "status-box is-empty";
          el.statusBox.textContent = copy.statusEmpty;
        } else if (res.errors.length > 0) {
          el.statusBox.className = "status-box is-error";
          el.statusBox.innerHTML = "<strong>" + copy.statusErrors(res.errors.length) + "</strong>";
          const ul = document.createElement("ul");
          ul.className = "status-list";
          for (const err of res.errors) {
            const li = document.createElement("li");
            li.textContent = err;
            ul.appendChild(li);
          }
          el.statusBox.appendChild(ul);
        } else {
          el.statusBox.className = "status-box is-valid";
          el.statusBox.textContent = copy.statusValid(res.activeDomains.length, res.resolved.length, state.level);
        }

        if (res.cp.warnings.length > 0) {
          el.sidebarWarning.classList.remove("hidden");
          el.sidebarWarning.textContent = res.cp.warnings[0].message;
        } else {
          el.sidebarWarning.classList.add("hidden");
          el.sidebarWarning.textContent = "";
        }

        el.specFilesList.innerHTML = "";
        const specFiles = computeSpecFiles(res);
        if (specFiles.length === 0) {
          const li = document.createElement("li");
          li.textContent = copy.noSpecFiles;
          el.specFilesList.appendChild(li);
        } else {
          for (const sf of specFiles) {
            const li = document.createElement("li");
            li.textContent = specDir + "/" + sf;
            el.specFilesList.appendChild(li);
          }
          const disc = getCurrentDiscipline();
          if (disc && disc.levels[state.level].requires_adr_dir) {
            const adrLi = document.createElement("li");
            adrLi.textContent = copy.adrNote;
            el.specFilesList.appendChild(adrLi);
          }
        }

        el.guideFilesList.innerHTML = "";
        for (const d of res.activeDomains) {
          const li = document.createElement("li");
          li.textContent = outDir + "/" + DATA.domainGuideFiles[d];
          el.guideFilesList.appendChild(li);
        }
        if (res.activeDomains.length > 0) {
          const mLi = document.createElement("li");
          mLi.textContent = ".playbook/manifest.json + AGENTS.md";
          el.guideFilesList.appendChild(mLi);
        }

        el.cliPreview.textContent = buildCliCommand(res);
        const disableExport = res.activeDomains.length === 0 || res.errors.length > 0;
        el.downloadFormBtn.disabled = disableExport;
        el.copyCliBtn.disabled = disableExport;
        el.downloadProfileBtn.disabled = res.activeDomains.length === 0;
        el.copyProfileBtn.disabled = res.activeDomains.length === 0;
      }

      function renderAll() {
        renderStaticChrome();
        const res = resolveCurrent();
        renderNav(res);
        renderPresets();
        renderProfileControls();
        renderCherryPicks(res);
        renderDomainChecks(res);
        renderSections(res);
        renderSummary(res);
      }

      el.langEnBtn.addEventListener("click", () => {
        state.lang = "en";
        renderAll();
      });

      el.langIdBtn.addEventListener("click", () => {
        state.lang = "id";
        renderAll();
      });

      el.themeToggle.addEventListener("click", () => {
        const root = document.documentElement;
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        el.themeToggle.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
        renderStaticChrome();
      });

      el.resetBtn.addEventListener("click", () => {
        state.preset = null;
        state.discipline = defaultDiscipline;
        state.cherryPicks = new Set();
        state.selected = new Set();
        state.projectName = "My Web App";
        state.summary = "";
        state.outDir = "docs/guide";
        state.specDir = "docs/spec";
        state.search = "";
        el.projectNameInput.value = state.projectName;
        el.projectSummaryInput.value = "";
        el.outDirInput.value = state.outDir;
        el.specDirInput.value = state.specDir;
        el.searchInput.value = "";
        applyLevelDefaults("L2", false);
        setFeedback(ui().fbReset);
        renderAll();
      });

      el.disciplineSelect.addEventListener("change", () => {
        state.preset = null;
        state.discipline = el.disciplineSelect.value;
        state.cherryPicks = new Set();
        state.selected = new Set();
        applyLevelDefaults(state.level, false);
        renderAll();
      });

      el.modeSelect.addEventListener("change", () => {
        state.preset = null;
        state.mode = el.modeSelect.value;
        applyLevelDefaults(state.level, true);
        renderAll();
      });

      el.exposureSelect.addEventListener("change", () => {
        state.preset = null;
        state.exposure = el.exposureSelect.value;
        renderSummary(resolveCurrent());
      });

      el.projectNameInput.addEventListener("input", () => {
        state.projectName = el.projectNameInput.value;
      });

      el.projectSummaryInput.addEventListener("input", () => {
        state.summary = el.projectSummaryInput.value;
      });

      el.outDirInput.addEventListener("input", () => {
        state.outDir = el.outDirInput.value;
        renderSummary(resolveCurrent());
      });

      el.specDirInput.addEventListener("input", () => {
        state.specDir = el.specDirInput.value;
        renderSummary(resolveCurrent());
      });

      el.searchInput.addEventListener("input", () => {
        state.search = el.searchInput.value;
        renderSections(resolveCurrent());
      });

      el.downloadProfileBtn.addEventListener("click", () => {
        triggerDownload("profile.yaml", buildProfileYaml(), "text/yaml;charset=utf-8");
        setFeedback(ui().fbDownloadedProfile);
      });

      el.downloadFormBtn.addEventListener("click", () => {
        const res = resolveCurrent();
        triggerDownload("PLAYBOOK_FORM.md", buildMarkdownForm(res), "text/markdown;charset=utf-8");
        setFeedback(ui().fbDownloadedForm);
      });

      el.copyProfileBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(buildProfileYaml());
          setFeedback(ui().fbCopiedProfile);
        } catch {
          setFeedback(ui().fbCopyFailed);
        }
      });

      el.copyCliBtn.addEventListener("click", async () => {
        const text = buildCliCommand(resolveCurrent());
        try {
          await navigator.clipboard.writeText(text);
          setFeedback(ui().fbCopiedCli);
        } catch {
          setFeedback(ui().fbCopyFailed);
        }
      });

      applyLevelDefaults("L2", false);
      renderAll();
    })();
  </script>
</body>
</html>
`;
  return html.replace(/\r\n/g, "\n");
}

// cli/src/ui/format.ts
import pc from "picocolors";
var defaultIO = {
  stdout: (text2) => process.stdout.write(`${text2}
`),
  stderr: (text2) => process.stderr.write(`${text2}
`)
};
function heading(title) {
  return pc.bold(pc.cyan(title));
}
function subheading(title) {
  return pc.bold(title);
}
function success(text2) {
  return `${pc.green("\u2713")} ${text2}`;
}
function info(text2) {
  return `${pc.blue("i")} ${text2}`;
}
function warn(text2) {
  return `${pc.yellow("!")} ${text2}`;
}
function error(text2) {
  return `${pc.red("\u2717")} ${text2}`;
}
function dim(text2) {
  return pc.dim(text2);
}
function formatResolutionErrors(errors) {
  return errors.map((e) => `  ${pc.red("\u2022")} [${e.code}] ${e.message}`).join("\n");
}
function formatResolutionWarnings(warnings) {
  return warnings.map((w) => `  ${pc.yellow("!")} [${w.code}] ${w.message}`).join("\n");
}
function formatValidationIssues(issues) {
  return issues.map((issue) => {
    const badge = issue.severity === "error" ? pc.red("ERROR") : pc.yellow("WARN");
    return `  ${badge} [${issue.code}] ${issue.filePath}
    ${issue.message}`;
  }).join("\n");
}

// cli/src/commands/form.ts
var DEFAULT_FILENAMES = {
  md: "PLAYBOOK_FORM.md",
  yaml: "playbook.form.yaml",
  web: "PLAYBOOK_FORM.html"
};
function parseFormat(raw) {
  const normalized = (raw ?? "md").trim().toLowerCase();
  if (normalized === "md" || normalized === "markdown") return "md";
  if (normalized === "yaml" || normalized === "yml") return "yaml";
  if (normalized === "web" || normalized === "html") return "web";
  return null;
}
function parseListInput(value) {
  if (!value) return [];
  const arr = Array.isArray(value) ? value : [value];
  return Array.from(
    new Set(
      arr.flatMap((item) => item.split(",")).map((item) => item.trim()).filter(Boolean)
    )
  );
}
function runForm(options = {}) {
  const io = options.io ?? defaultIO;
  const projectRoot = resolve5(options.projectRoot ?? process.cwd());
  const format = parseFormat(options.format);
  let explicitLang;
  if (options.lang !== void 0) {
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
  const catalogDir = options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();
  let catalog;
  try {
    catalog = loadCatalog(catalogDir);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  let profile = null;
  try {
    profile = readProfile(projectRoot, options.profile);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  const lang = explicitLang ?? profile?.lang ?? DEFAULT_LANG;
  const messages = getMessages(lang);
  if (options.profile && !profile) {
    io.stderr(error(messages.errors.missingProfile(resolve5(projectRoot, options.profile))));
    return 1;
  }
  const cliCherryPicks = parseListInput(options.cherryPick);
  let disciplines = profile?.disciplines;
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
    const mergedCherryPicks = cliCherryPicks.length > 0 ? Array.from(/* @__PURE__ */ new Set([...baseEntry?.cherry_picks ?? [], ...cliCherryPicks])) : [...baseEntry?.cherry_picks ?? []];
    disciplines = {
      ...profile?.disciplines ?? {},
      [discId]: {
        level: parsedLevel.data,
        mode: baseEntry?.mode ?? loadedDisc.config.levels[parsedLevel.data].default_mode,
        ...baseEntry?.exposure ? { exposure: baseEntry.exposure } : {},
        cherry_picks: mergedCherryPicks
      }
    };
  }
  const targetRel = options.out?.trim() || DEFAULT_FILENAMES[format];
  const targetPath = resolve5(projectRoot, targetRel);
  if (existsSync5(targetPath) && !options.force) {
    io.stderr(
      error(
        lang === "id" ? `File ${targetRel} sudah ada. Gunakan --force untuk menimpa atau pilih path lain dengan --out.` : `File ${targetRel} already exists. Pass --force to overwrite or choose another path with --out.`
      )
    );
    return 1;
  }
  let content;
  try {
    const genOpts = {
      profile: profile ?? void 0,
      disciplines,
      presetId: options.preset ?? null,
      outDir: options.guideOut,
      specDir: options.specDir,
      lang
    };
    content = format === "web" ? generateWebFormHtml(catalog, { defaultLang: lang }) : format === "md" ? generateMarkdownForm(catalog, genOpts) : generateYamlForm(catalog, genOpts);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  mkdirSync3(dirname3(targetPath), { recursive: true });
  writeFileSync3(targetPath, content, "utf8");
  io.stdout(
    [
      heading(`${messages.cli.banner} form`),
      success(messages.commands.form.created(targetPath)),
      info(
        format === "web" ? lang === "id" ? `Buka ${targetRel} langsung di browser untuk konfigurasi interaktif offline.` : `Open ${targetRel} directly in your browser for interactive offline configuration.` : lang === "id" ? `Pratinjau: specforge init --config ${targetRel} --lang ${lang} --dry-run` : `Preview: specforge init --config ${targetRel} --dry-run`
      )
    ].join("\n")
  );
  return 0;
}

// cli/src/commands/init.ts
import { existsSync as existsSync6 } from "fs";
import { basename as basename3, resolve as resolve6 } from "path";

// cli/src/core/compiler.ts
var FENCE_RE = /^(`{3,}|~{3,})(.*)$/;
var H2_RE = /^##\s+(?:\d+[.)]\s+)?(.+)$/;
function compareText3(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function updateFenceState2(line, activeFence) {
  const trimmed = line.trimStart();
  const match = FENCE_RE.exec(trimmed);
  if (!match) {
    return activeFence;
  }
  const marker = match[1];
  const rest = match[2] ?? "";
  const char = marker[0];
  if (activeFence === null) {
    if (char === "`" && rest.includes("`")) {
      return null;
    }
    return { char, length: marker.length };
  }
  if (char === activeFence.char && marker.length >= activeFence.length && rest.trim() === "") {
    return null;
  }
  return activeFence;
}
function numberLevel2Headings(body, startNumber) {
  let current = startNumber;
  let activeFence = null;
  const lines = body.split("\n").map((line) => {
    const wasInFence = activeFence !== null;
    activeFence = updateFenceState2(line, activeFence);
    if (wasInFence || activeFence !== null) {
      return line;
    }
    const match = H2_RE.exec(line);
    if (!match) {
      return line;
    }
    const heading2 = `## ${current}. ${match[1].trim()}`;
    current += 1;
    return heading2;
  });
  return { text: lines.join("\n").trim(), nextNumber: current };
}
function normalizeSpecDir2(specDir) {
  const raw = (specDir ?? "docs/spec").replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
  return raw.length > 0 ? raw : "docs/spec";
}
function getStackTier(mod, domain) {
  if (mod.frontmatter.id === `${domain}/_core` || mod.frontmatter.domain === domain && mod.frontmatter.group === "core") {
    return 0;
  }
  if (mod.frontmatter.domain === domain && (mod.frontmatter.discipline_delta !== void 0 || mod.frontmatter.group === "discipline")) {
    return 1;
  }
  return 2;
}
function compareTargetedEntries(a, b, domain) {
  const tierDiff = getStackTier(a.module, domain) - getStackTier(b.module, domain);
  if (tierDiff !== 0) {
    return tierDiff;
  }
  if (getStackTier(a.module, domain) === 1) {
    const aDisc = a.module.frontmatter.discipline_delta ?? a.module.frontmatter.id;
    const bDisc = b.module.frontmatter.discipline_delta ?? b.module.frontmatter.id;
    const discCmp = compareText3(aDisc, bDisc);
    if (discCmp !== 0) {
      return discCmp;
    }
  }
  const orderCmp = a.module.frontmatter.order - b.module.frontmatter.order;
  if (orderCmp !== 0) {
    return orderCmp;
  }
  return compareText3(a.module.frontmatter.id, b.module.frontmatter.id);
}
function formatProfileSummary(resolved) {
  const entries = Object.entries(resolved.disciplines).sort(([a], [b]) => compareText3(a, b));
  const profileParts = [];
  const levelParts = [];
  const allCherryPicks = [];
  for (const [discId, entry] of entries) {
    const modePart = entry.mode ? `/${entry.mode}` : "";
    profileParts.push(`${discId}:${entry.level}${modePart}`);
    levelParts.push(`${discId}=${entry.level}`);
    for (const cp of entry.cherry_picks) {
      allCherryPicks.push(`${discId}:${cp}`);
    }
  }
  return {
    profileInline: profileParts.join(", "),
    levelsInline: levelParts.join(", "),
    cherryPicksInline: allCherryPicks.length > 0 ? allCherryPicks.join(", ") : "none"
  };
}
function formatPairedSpecRef(domain, effectiveLevel, specDir, lang) {
  if (!isSpecDomain(domain)) {
    return null;
  }
  if (effectiveLevel === "L1") {
    return `\`${specDir}/${PROJECT_BRIEF_FILENAME}\``;
  }
  if (effectiveLevel === "L2") {
    return `\`${specDir}/${PROJECT_SPEC_FILENAME}\``;
  }
  const specFile = getSpecFilename(domain);
  return lang === "id" ? `\`${specDir}/${specFile}\` (induk: \`${specDir}/${PROJECT_SPEC_FILENAME}\`)` : `\`${specDir}/${specFile}\` (parent: \`${specDir}/${PROJECT_SPEC_FILENAME}\`)`;
}
function getFallbackLevel(resolved) {
  let highest = "L1";
  for (const entry of Object.values(resolved.disciplines)) {
    highest = maxLevel(highest, entry.level);
  }
  return highest;
}
function compileGuides(input) {
  const { resolved, catalogVersion, presetId } = input;
  if (!resolved.ok) {
    const summary = resolved.errors.map((e) => e.message).join("; ");
    throw new Error(`Cannot compile guides with resolution errors: ${summary}`);
  }
  const lang = input.lang ?? DEFAULT_LANG;
  const messages = getMessages(lang);
  const activeSet = new Set(resolved.activeDomains);
  const orderedActiveDomains = DOMAINS.filter((d) => activeSet.has(d));
  const presetLabel = presetId ?? "custom";
  const specDir = normalizeSpecDir2(input.specDir);
  const { profileInline, levelsInline, cherryPicksInline } = formatProfileSummary(resolved);
  const fallbackLevel = getFallbackLevel(resolved);
  return orderedActiveDomains.map((domain) => {
    const entries = [];
    for (const mod of resolved.resolved) {
      for (const fragment of mod.fragments) {
        if (fragment.target === domain) {
          entries.push({ module: mod, fragment });
        }
      }
    }
    entries.sort((a, b) => compareTargetedEntries(a, b, domain));
    const domainLevel = resolved.domainEffectiveLevels[domain] ?? fallbackLevel;
    const moduleIds = entries.map((e) => e.module.frontmatter.id);
    const filename = getGuideFilename(domain);
    const domainMeta = getDomainLabel(domain, lang);
    const pairedSpec = formatPairedSpecRef(domain, domainLevel, specDir, lang);
    const headerLines = [
      `<!-- AUTO-GENERATED by specforge v${catalogVersion} | DO NOT EDIT MANUALLY -->`,
      `<!-- Profile: ${profileInline} | Cherry-Picks: ${cherryPicksInline} | Preset: ${presetLabel} | Lang: ${lang} -->`,
      `<!-- Modules: ${moduleIds.join(", ")} -->`,
      "",
      `# ${messages.guide.compiledBanner(domainMeta.label)}`,
      "",
      `> ${messages.guide.generatedBy(catalogVersion)} (${messages.guide.presetLabel}: \`${presetLabel}\`). ${messages.guide.aiExecutionNote}`,
      `> ${messages.guide.profileLabel}: \`${profileInline}\` | ${messages.guide.levelLabel}: \`${levelsInline}\` | ${messages.guide.cherryPicksLabel}: \`${cherryPicksInline}\``,
      `> ${messages.guide.activeModulesLabel}: ${moduleIds.map((id) => `\`${id}\``).join(", ")}`
    ];
    if (pairedSpec !== null) {
      headerLines.push(`> ${messages.guide.pairedSpecLabel}: ${pairedSpec}`);
    }
    const relatedDomains = orderedActiveDomains.filter((other) => other !== domain);
    if (relatedDomains.length > 0) {
      const links = relatedDomains.map((other) => {
        const otherFile = getGuideFilename(other);
        return `[${otherFile}](./${otherFile})`;
      }).join(" | ");
      const relatedPrefix = lang === "id" ? "Panduan terkait" : "Related guides";
      headerLines.push(`> ${relatedPrefix}: ${links}`);
    }
    const sections = [];
    const checklistItems = [];
    const seenChecklist = /* @__PURE__ */ new Set();
    let sectionNumber = 1;
    for (const entry of entries) {
      const modLevel = resolved.effectiveLevels[entry.module.frontmatter.id] ?? domainLevel;
      const filtered = filterFragmentByLevel(entry.fragment, modLevel, entry.module.filePath);
      if (filtered.body.length > 0) {
        const numbered = numberLevel2Headings(filtered.body, sectionNumber);
        sectionNumber = numbered.nextNumber;
        sections.push(numbered.text);
      }
      for (const item of filtered.checklist) {
        if (!seenChecklist.has(item)) {
          seenChecklist.add(item);
          checklistItems.push(item);
        }
      }
    }
    if (checklistItems.length > 0) {
      const checklistBlock = [
        `## ${sectionNumber}. ${messages.guide.checklistHeading}`,
        "",
        ...checklistItems.map((item) => `- [ ] ${item}`)
      ].join("\n");
      sections.push(checklistBlock);
    }
    const content = [headerLines.join("\n"), "---", ...sections].join("\n\n").replace(/\r\n/g, "\n") + "\n";
    return {
      domain,
      filename,
      effectiveLevel: domainLevel,
      moduleIds,
      content
    };
  });
}

// cli/src/core/resolver.ts
var BRIDGE_CORE_ID = "bridges/conventions/_core";
var MAX_AUTO_INCLUDE_PASSES = 20;
function compareText4(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function isDomainActive(mod, activeSet) {
  return mod.frontmatter.domain === "bridge" || activeSet.has(mod.frontmatter.domain);
}
function normalizeDisciplines(input) {
  const result = {};
  for (const id of Object.keys(input).sort(compareText4)) {
    const entry = input[id];
    result[id] = {
      level: entry.level,
      ...entry.mode !== void 0 ? { mode: entry.mode } : {},
      ...entry.exposure !== void 0 ? { exposure: entry.exposure } : {},
      cherry_picks: Array.from(new Set(entry.cherry_picks ?? []))
    };
  }
  return result;
}
function getHighestDisciplineLevel(disciplines) {
  let highest = "L1";
  for (const entry of Object.values(disciplines)) {
    highest = maxLevel(highest, entry.level);
  }
  return highest;
}
function collectCherryPickContext(catalog, disciplines, lang) {
  const messages = getMessages(lang);
  const activeCherryPicks = [];
  const unlockedDomains = /* @__PURE__ */ new Set();
  const unlockedDomainLevels = /* @__PURE__ */ new Map();
  const unlockedModuleLevels = /* @__PURE__ */ new Map();
  const warnings = [];
  const errors = [];
  for (const [discId, entry] of Object.entries(disciplines)) {
    const loadedDisc = catalog.getDiscipline(discId);
    if (!loadedDisc) {
      errors.push({
        code: "unknown_discipline",
        target: discId,
        message: messages.errors.unknownDiscipline(discId)
      });
      continue;
    }
    const byFromLevel = /* @__PURE__ */ new Map();
    const threshold = loadedDisc.capabilities?.guardrail.warning_threshold ?? 3;
    for (const cpId of entry.cherry_picks) {
      const bundle = catalog.getCapabilityBundle(discId, cpId);
      if (!bundle) {
        errors.push({
          code: "unknown_cherry_pick",
          target: cpId,
          message: `Unknown cherry-pick capability "${cpId}" for discipline "${discId}"`
        });
        continue;
      }
      if (!bundle.allowed_base_levels.includes(entry.level)) {
        errors.push({
          code: "invalid_cherry_pick_level",
          target: cpId,
          message: `Cherry-pick "${cpId}" (from ${bundle.from_level}) is only allowed on base level(s) ${bundle.allowed_base_levels.join(", ")}, not ${entry.level}`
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
          message: messages.warnings.cherryPickThreshold(ids.length, fromLevel, entry.level)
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
    errors
  };
}
function computeEffectiveLevel(mod, disciplines, unlockedDomainLevels, unlockedModuleLevels) {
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
function detectAutoIncludeCycle(catalog, startIds, activeSet, activeDisciplineIds) {
  const state = /* @__PURE__ */ new Map();
  const stack = [];
  function dfs(id) {
    state.set(id, 1);
    stack.push(id);
    const mod = catalog.getModule(id);
    if (mod) {
      for (const nextId of mod.frontmatter.auto_include) {
        const nextMod = catalog.getModule(nextId);
        if (!nextMod || !isDomainActive(nextMod, activeSet) || !isModuleApplicableToDisciplines(nextMod, activeDisciplineIds)) {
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
function collectSatisfiedTokens(modules) {
  const tokens = /* @__PURE__ */ new Set();
  for (const mod of modules) {
    tokens.add(mod.frontmatter.id);
    for (const cap of mod.frontmatter.provides) {
      tokens.add(cap);
    }
  }
  return tokens;
}
function findConflictsBetween(a, b) {
  if (a.frontmatter.id === b.frontmatter.id) {
    return null;
  }
  const bTokens = /* @__PURE__ */ new Set([b.frontmatter.id, ...b.frontmatter.provides]);
  for (const ref of a.frontmatter.conflicts) {
    if (bTokens.has(ref)) {
      return `"${a.frontmatter.id}" conflicts with "${b.frontmatter.id}" (rule: ${ref})`;
    }
  }
  const aTokens = /* @__PURE__ */ new Set([a.frontmatter.id, ...a.frontmatter.provides]);
  for (const ref of b.frontmatter.conflicts) {
    if (aTokens.has(ref)) {
      return `"${b.frontmatter.id}" conflicts with "${a.frontmatter.id}" (rule: ${ref})`;
    }
  }
  return null;
}
function resolveSelection(catalog, input) {
  const lang = input.lang ?? DEFAULT_LANG;
  const disciplines = normalizeDisciplines(input.disciplines);
  const activeDisciplineIds = new Set(Object.keys(disciplines));
  const sortedDisciplineIds = Object.keys(disciplines).sort(compareText4);
  const selected = Array.from(new Set(input.selectedModuleIds));
  const cpContext = collectCherryPickContext(catalog, disciplines, lang);
  const errors = [...cpContext.errors];
  const warnings = [...cpContext.warnings];
  const activeSet = /* @__PURE__ */ new Set([...input.activeDomains, ...cpContext.unlockedDomains]);
  const activeDomains = DOMAINS.filter((domain) => activeSet.has(domain));
  const resolvedMap = /* @__PURE__ */ new Map();
  const autoIncludedSet = /* @__PURE__ */ new Set();
  const effectiveLevelMap = /* @__PURE__ */ new Map();
  const domainEffectiveLevels = {};
  const highestBaseLevel = getHighestDisciplineLevel(disciplines);
  for (const domain of activeDomains) {
    const domElevation = cpContext.unlockedDomainLevels.get(domain);
    domainEffectiveLevels[domain] = domElevation ? maxLevel(highestBaseLevel, domElevation) : highestBaseLevel;
  }
  for (const id of selected) {
    const mod = catalog.getModule(id);
    if (!mod) {
      errors.push({
        code: "unknown_module",
        moduleId: id,
        message: `Unknown module ID: "${id}"`
      });
      continue;
    }
    if (!isModuleApplicableToDisciplines(mod, activeDisciplineIds)) {
      errors.push({
        code: "incompatible_discipline",
        moduleId: id,
        target: mod.frontmatter.disciplines.join(", "),
        message: `Module "${id}" requires discipline(s) [${mod.frontmatter.disciplines.join(", ")}]`
      });
      continue;
    }
    if (!isDomainActive(mod, activeSet)) {
      errors.push({
        code: "inactive_domain",
        moduleId: id,
        target: mod.frontmatter.domain,
        message: `Module "${id}" belongs to inactive domain "${mod.frontmatter.domain}"`
      });
      continue;
    }
    const effective = computeEffectiveLevel(
      mod,
      disciplines,
      cpContext.unlockedDomainLevels,
      cpContext.unlockedModuleLevels
    );
    if (!isLevelInRange(effective, mod.frontmatter.min_level, mod.frontmatter.max_level)) {
      errors.push({
        code: "level_out_of_range",
        moduleId: id,
        target: `${mod.frontmatter.min_level}..${mod.frontmatter.max_level}`,
        message: `Module "${id}" requires level ${mod.frontmatter.min_level}..${mod.frontmatter.max_level}, but effective level is ${effective}`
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
        message: `Missing required core module "${coreId}" for active domain "${domain}"`
      });
    } else {
      const effective = computeEffectiveLevel(
        coreMod,
        disciplines,
        cpContext.unlockedDomainLevels,
        cpContext.unlockedModuleLevels
      );
      if (!isLevelInRange(effective, coreMod.frontmatter.min_level, coreMod.frontmatter.max_level)) {
        errors.push({
          code: "level_out_of_range",
          moduleId: coreId,
          target: `${coreMod.frontmatter.min_level}..${coreMod.frontmatter.max_level}`,
          message: `Core module "${coreId}" requires level ${coreMod.frontmatter.min_level}..${coreMod.frontmatter.max_level}, but effective level is ${effective}`
        });
      } else {
        if (!resolvedMap.has(coreId)) {
          resolvedMap.set(coreId, coreMod);
          autoIncludedSet.add(coreId);
        }
        effectiveLevelMap.set(coreId, effective);
        domainEffectiveLevels[domain] = maxLevel(
          domainEffectiveLevels[domain] ?? effective,
          effective
        );
      }
    }
    for (const discId of sortedDisciplineIds) {
      const deltaMod = catalog.getDisciplineDeltaModule(domain, discId);
      if (!deltaMod) {
        continue;
      }
      const discEntry = disciplines[discId];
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
          message: `Cherry-pick "${activeCp.bundle.id}" references unknown module "${modId}"`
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
        cpContext.unlockedModuleLevels
      );
      if (!isLevelInRange(effective, mod.frontmatter.min_level, mod.frontmatter.max_level)) {
        errors.push({
          code: "level_out_of_range",
          moduleId: modId,
          target: `${mod.frontmatter.min_level}..${mod.frontmatter.max_level}`,
          message: `Auto-selected cherry-pick module "${modId}" requires ${mod.frontmatter.min_level}..${mod.frontmatter.max_level}, effective level is ${effective}`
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
    activeDisciplineIds
  );
  if (cycle) {
    errors.push({
      code: "auto_include_cycle",
      moduleId: cycle[0],
      message: `Circular auto_include detected: ${cycle.join(" -> ")}`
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
              message: `Module "${mod.frontmatter.id}" auto_includes unknown module "${incId}"`
            });
            continue;
          }
          if (!isDomainActive(incMod, activeSet) || !isModuleApplicableToDisciplines(incMod, activeDisciplineIds)) {
            continue;
          }
          const baseIncLevel = computeEffectiveLevel(
            incMod,
            disciplines,
            cpContext.unlockedDomainLevels,
            cpContext.unlockedModuleLevels
          );
          const inheritedLevel = maxLevel(baseIncLevel, parentLevel);
          if (!isLevelInRange(inheritedLevel, incMod.frontmatter.min_level, incMod.frontmatter.max_level)) {
            errors.push({
              code: "level_out_of_range",
              moduleId: incId,
              target: `${incMod.frontmatter.min_level}..${incMod.frontmatter.max_level}`,
              message: `Auto-included module "${incId}" requires ${incMod.frontmatter.min_level}..${incMod.frontmatter.max_level}, effective level is ${inheritedLevel}`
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
    (mod) => mod.frontmatter.domain === "bridge"
  );
  if (activeBridges.length > 0 && !resolvedMap.has(BRIDGE_CORE_ID)) {
    const bridgeCore = catalog.getModule(BRIDGE_CORE_ID);
    if (!bridgeCore) {
      errors.push({
        code: "missing_core",
        moduleId: BRIDGE_CORE_ID,
        target: "bridge",
        message: `Missing required bridge core module "${BRIDGE_CORE_ID}"`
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
    const domainCmp = compareText4(a.frontmatter.domain, b.frontmatter.domain);
    if (domainCmp !== 0) return domainCmp;
    const orderCmp = a.frontmatter.order - b.frontmatter.order;
    if (orderCmp !== 0) return orderCmp;
    return compareText4(a.frontmatter.id, b.frontmatter.id);
  });
  const satisfied = collectSatisfiedTokens(resolved);
  for (const mod of resolved) {
    for (const req of mod.frontmatter.requires) {
      if (!satisfied.has(req)) {
        errors.push({
          code: "missing_requirement",
          moduleId: mod.frontmatter.id,
          target: req,
          message: `Module "${mod.frontmatter.id}" requires "${req}" which is not satisfied`
        });
      }
    }
  }
  const reportedPairs = /* @__PURE__ */ new Set();
  for (let i = 0; i < resolved.length; i += 1) {
    const a = resolved[i];
    for (let j = i + 1; j < resolved.length; j += 1) {
      const b = resolved[j];
      const conflictMsg = findConflictsBetween(a, b);
      if (conflictMsg) {
        const pairKey = [a.frontmatter.id, b.frontmatter.id].sort(compareText4).join("|");
        if (!reportedPairs.has(pairKey)) {
          reportedPairs.add(pairKey);
          errors.push({
            code: "conflict",
            moduleId: a.frontmatter.id,
            target: b.frontmatter.id,
            message: conflictMsg
          });
        }
      }
    }
  }
  const effectiveLevels = {};
  for (const mod of resolved) {
    effectiveLevels[mod.frontmatter.id] = effectiveLevelMap.get(mod.frontmatter.id) ?? highestBaseLevel;
  }
  return {
    ok: errors.length === 0,
    disciplines,
    activeDomains,
    activeCherryPicks: cpContext.activeCherryPicks,
    selected,
    autoIncluded: Array.from(autoIncludedSet).sort(compareText4),
    resolved,
    resolvedIds: resolved.map((m) => m.frontmatter.id),
    effectiveLevels,
    domainEffectiveLevels,
    warnings,
    errors
  };
}
function getCompatibleOptions(catalog, input) {
  const lang = input.lang ?? DEFAULT_LANG;
  const disciplines = normalizeDisciplines(input.disciplines);
  const activeDisciplineIds = new Set(Object.keys(disciplines));
  const cpContext = collectCherryPickContext(catalog, disciplines, lang);
  const activeSet = /* @__PURE__ */ new Set([...input.activeDomains, ...cpContext.unlockedDomains]);
  const base = resolveSelection(catalog, {
    disciplines,
    activeDomains: input.activeDomains,
    selectedModuleIds: input.currentSelection,
    lang
  });
  const compatible = [];
  const incompatible = [];
  for (const candidate of input.candidates) {
    const reasons = [];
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
      cpContext.unlockedModuleLevels
    );
    if (!isLevelInRange(effective, candidate.frontmatter.min_level, candidate.frontmatter.max_level)) {
      reasons.push(
        `Requires level ${candidate.frontmatter.min_level}..${candidate.frontmatter.max_level} (current: ${effective})`
      );
    }
    const candidateBundle = [candidate];
    for (const incId of candidate.frontmatter.auto_include) {
      const incMod = catalog.getModule(incId);
      if (incMod && isDomainActive(incMod, activeSet) && isModuleApplicableToDisciplines(incMod, activeDisciplineIds)) {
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

// cli/src/ui/wizard.ts
import * as clack from "@clack/prompts";
var clackPromptAdapter = {
  intro: (title) => clack.intro(title),
  outro: (message) => clack.outro(message),
  note: (message, title) => clack.note(message, title),
  cancel: (message) => clack.cancel(message),
  isCancel: (value) => clack.isCancel(value),
  select: (opts) => clack.select({
    message: opts.message,
    options: opts.options,
    initialValue: opts.initialValue
  }),
  multiselect: (opts) => clack.multiselect({
    message: opts.message,
    options: opts.options,
    initialValues: opts.initialValues,
    required: opts.required
  }),
  text: (opts) => clack.text(opts)
};
async function runWizard(catalog, options = {}) {
  const prompts = options.prompts ?? clackPromptAdapter;
  const lang = options.lang ?? DEFAULT_LANG;
  const messages = getMessages(lang);
  const mode = options.mode ?? "init";
  const initial = options.initialSelection;
  const defaultOutDir = initial?.outDir ?? options.defaultOutDir ?? "docs/guide";
  const defaultSpecDir = initial?.specDir ?? options.defaultSpecDir ?? "docs/spec";
  prompts.intro(
    mode === "reconfigure" ? `specforge reconfigure (v${catalog.version})` : `specforge init (v${catalog.version})`
  );
  if (mode === "init" && catalog.presets.length > 0 && !initial?.disciplines) {
    const modeOptions = [
      ...catalog.presets.map((p) => ({
        value: `preset:${p.config.id}`,
        label: `Preset [${p.config.level}]: ${pickText(p.config.title, lang)}`,
        hint: `${p.config.id} (${p.config.domains.join(", ")})`
      })),
      {
        value: "custom",
        label: lang === "id" ? "Custom (pilih disiplin, level, domain, dan modul manual)" : "Custom (choose discipline, level, domains, and modules manually)",
        hint: lang === "id" ? "wizard interaktif" : "interactive wizard"
      }
    ];
    const pickedMode = await prompts.select({
      message: lang === "id" ? "Pilih preset siap pakai atau konfigurasi custom:" : "Select a ready-made preset or custom configuration:",
      options: modeOptions,
      initialValue: initial?.preset ? `preset:${initial.preset}` : void 0
    });
    if (prompts.isCancel(pickedMode)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    if (pickedMode.startsWith("preset:")) {
      const presetId = pickedMode.slice("preset:".length);
      const preset = catalog.getPreset(presetId);
      if (!preset) {
        prompts.cancel(messages.errors.unknownPreset(presetId));
        return null;
      }
      const outDirInput = await prompts.text({
        message: messages.wizard.outDirPrompt,
        placeholder: defaultOutDir,
        defaultValue: defaultOutDir,
        initialValue: defaultOutDir
      });
      if (prompts.isCancel(outDirInput)) {
        prompts.cancel(messages.common.cancelled);
        return null;
      }
      return {
        disciplines: {
          [preset.config.discipline]: {
            level: preset.config.level,
            ...preset.config.mode ? { mode: preset.config.mode } : {},
            ...preset.config.exposure ? { exposure: preset.config.exposure } : {},
            cherry_picks: [...preset.config.cherry_picks]
          }
        },
        domains: [...preset.config.domains],
        preset: preset.config.id,
        selected: [...preset.config.modules],
        outDir: outDirInput.trim() || defaultOutDir,
        specDir: defaultSpecDir
      };
    }
  }
  const initialDiscEntries = Object.entries(initial?.disciplines ?? {});
  const initialDiscId = initialDiscEntries[0]?.[0];
  const initialDiscEntry = initialDiscEntries[0]?.[1];
  let disciplineId;
  if (catalog.disciplines.length === 1) {
    disciplineId = catalog.disciplines[0].config.id;
  } else if (catalog.disciplines.length > 1) {
    const pickedDisc = await prompts.select({
      message: messages.wizard.selectDiscipline,
      options: catalog.disciplines.map((d) => ({
        value: d.config.id,
        label: pickText(d.config.name, lang),
        hint: pickText(d.config.description, lang)
      })),
      initialValue: initialDiscId
    });
    if (prompts.isCancel(pickedDisc)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    disciplineId = pickedDisc;
  } else {
    disciplineId = initialDiscId ?? "web";
  }
  const loadedDisc = catalog.getDiscipline(disciplineId);
  const levelOptions = LEVELS.map((level) => {
    const def = loadedDisc?.config.levels[level];
    return {
      value: level,
      label: def ? `${level} - ${pickText(def.title, lang)}` : level,
      hint: def ? pickText(def.summary, lang) : void 0
    };
  });
  const pickedLevel = await prompts.select({
    message: messages.wizard.selectLevel,
    options: levelOptions,
    initialValue: initialDiscEntry?.level ?? "L2"
  });
  if (prompts.isCancel(pickedLevel)) {
    prompts.cancel(messages.common.cancelled);
    return null;
  }
  let selectedMode = initialDiscEntry?.mode;
  const availableModes = (loadedDisc?.config.modes ?? []).filter(
    (m) => isLevelInRange(pickedLevel, m.min_level, m.max_level)
  );
  if (availableModes.length === 1) {
    selectedMode = availableModes[0].id;
  } else if (availableModes.length > 1) {
    const pickedMode = await prompts.select({
      message: messages.wizard.selectMode,
      options: availableModes.map((m) => ({
        value: m.id,
        label: pickText(m.label, lang),
        hint: pickText(m.description, lang)
      })),
      initialValue: selectedMode && availableModes.some((m) => m.id === selectedMode) ? selectedMode : loadedDisc?.config.levels[pickedLevel].default_mode
    });
    if (prompts.isCancel(pickedMode)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    selectedMode = pickedMode;
  } else {
    selectedMode = void 0;
  }
  let selectedExposure = initialDiscEntry?.exposure;
  const availableExposures = (loadedDisc?.config.exposures ?? []).filter(
    (e) => compareLevels(pickedLevel, e.min_level) >= 0
  );
  if (availableExposures.length > 0) {
    const pickedExposure = await prompts.select({
      message: messages.wizard.selectExposure,
      options: availableExposures.map((e) => ({
        value: e.id,
        label: pickText(e.label, lang),
        hint: pickText(e.description, lang)
      })),
      initialValue: selectedExposure && availableExposures.some((e) => e.id === selectedExposure) ? selectedExposure : loadedDisc?.config.levels[pickedLevel].default_exposure
    });
    if (prompts.isCancel(pickedExposure)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    selectedExposure = pickedExposure;
  } else {
    selectedExposure = void 0;
  }
  const availableCherryPicks = catalog.getCapabilitiesForLevel(disciplineId, pickedLevel);
  let selectedCherryPicks = [];
  if (availableCherryPicks.length > 0) {
    const initialCpSet = new Set(initialDiscEntry?.cherry_picks ?? []);
    const pickedCp = await prompts.multiselect({
      message: messages.wizard.selectCherryPicks,
      options: availableCherryPicks.map((cp) => ({
        value: cp.id,
        label: `${pickText(cp.title, lang)} (${cp.from_level})`,
        hint: pickText(cp.why_it_matters, lang)
      })),
      initialValues: availableCherryPicks.map((cp) => cp.id).filter((id) => initialCpSet.has(id)),
      required: false
    });
    if (prompts.isCancel(pickedCp)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    selectedCherryPicks = pickedCp;
  }
  const disciplines = {
    [disciplineId]: {
      level: pickedLevel,
      ...selectedMode ? { mode: selectedMode } : {},
      ...selectedExposure ? { exposure: selectedExposure } : {},
      cherry_picks: selectedCherryPicks
    }
  };
  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);
  for (const warning of warnings) {
    prompts.note(warning.message, messages.common.warning);
  }
  const derivedDomains = deriveProfileDomains(catalog, disciplines);
  const initialDomains = initial?.domains && initial.domains.length > 0 ? DOMAINS.filter((d) => initial.domains.includes(d) || derivedDomains.includes(d)) : derivedDomains;
  const pickedDomains = await prompts.multiselect({
    message: messages.wizard.selectDomains,
    options: DOMAINS.map((domain) => {
      const { label, hint } = getDomainLabel(domain, lang);
      return { value: domain, label, hint };
    }),
    initialValues: initialDomains,
    required: true
  });
  if (prompts.isCancel(pickedDomains)) {
    prompts.cancel(messages.common.cancelled);
    return null;
  }
  const activeSet = new Set(pickedDomains);
  const activeDomains = DOMAINS.filter((d) => activeSet.has(d));
  const initialSelectedSet = new Set(initial?.selected ?? []);
  const selected = [];
  for (const domain of DOMAIN_SECTION_ORDER) {
    if (domain !== "bridge" && !activeSet.has(domain)) {
      continue;
    }
    const visibleDomainModules = catalog.getVisibleModules({
      disciplines,
      domain,
      includeInternal: false
    });
    if (visibleDomainModules.length === 0) {
      continue;
    }
    const groups = sortGroupNames(
      domain,
      Array.from(new Set(visibleDomainModules.map((m) => m.frontmatter.group)))
    );
    for (const group of groups) {
      const groupModules = visibleDomainModules.filter((m) => m.frontmatter.group === group);
      const { compatible } = getCompatibleOptions(catalog, {
        disciplines,
        activeDomains,
        currentSelection: selected,
        candidates: groupModules,
        lang
      });
      if (compatible.length === 0) {
        continue;
      }
      const groupMeta = getGroupMeta(domain, group, lang);
      const isMulti = isMultiSelectGroup(domain, group);
      const promptOptions = compatible.map((mod) => ({
        value: mod.frontmatter.id,
        label: mod.frontmatter.title,
        hint: mod.frontmatter.description
      }));
      if (isMulti) {
        const preselected = compatible.map((m) => m.frontmatter.id).filter((id) => initialSelectedSet.has(id));
        const picked = await prompts.multiselect({
          message: `[${domain}] ${messages.wizard.selectGroupMulti(groupMeta.title)}`,
          options: promptOptions,
          initialValues: preselected,
          required: false
        });
        if (prompts.isCancel(picked)) {
          prompts.cancel(messages.common.cancelled);
          return null;
        }
        selected.push(...picked);
      } else {
        const preselected = compatible.find(
          (m) => initialSelectedSet.has(m.frontmatter.id)
        )?.frontmatter.id;
        const picked = await prompts.select({
          message: `[${domain}] ${messages.wizard.selectGroupSingle(groupMeta.title)}`,
          options: promptOptions,
          initialValue: preselected
        });
        if (prompts.isCancel(picked)) {
          prompts.cancel(messages.common.cancelled);
          return null;
        }
        selected.push(picked);
      }
    }
  }
  let outDir = defaultOutDir;
  let specDir = defaultSpecDir;
  if (mode === "init") {
    const outDirInput = await prompts.text({
      message: messages.wizard.outDirPrompt,
      placeholder: defaultOutDir,
      defaultValue: defaultOutDir,
      initialValue: defaultOutDir
    });
    if (prompts.isCancel(outDirInput)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    outDir = outDirInput.trim() || defaultOutDir;
    const specDirInput = await prompts.text({
      message: messages.wizard.specDirPrompt,
      placeholder: defaultSpecDir,
      defaultValue: defaultSpecDir,
      initialValue: defaultSpecDir
    });
    if (prompts.isCancel(specDirInput)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    specDir = specDirInput.trim() || defaultSpecDir;
  }
  return {
    disciplines,
    domains: activeDomains,
    preset: null,
    selected: Array.from(new Set(selected)),
    outDir,
    specDir
  };
}

// cli/src/commands/init.ts
function parseCsv(value) {
  if (!value) {
    return [];
  }
  const list = Array.isArray(value) ? value : [value];
  return Array.from(
    new Set(
      list.flatMap((entry) => entry.split(",")).map((item) => item.trim()).filter((item) => item.length > 0)
    )
  );
}
function parseDomainsCsv(value) {
  const rawItems = parseCsv(value);
  if (rawItems.length === 0) {
    return { error: "At least one domain must be provided." };
  }
  const domains = [];
  for (const item of rawItems) {
    const parsed = DomainSchema.safeParse(item);
    if (!parsed.success) {
      return {
        error: `Invalid domain "${item}". Valid domains: ${DOMAINS.join(", ")}`
      };
    }
    if (!domains.includes(parsed.data)) {
      domains.push(parsed.data);
    }
  }
  return { domains };
}
async function runInit(options = {}) {
  const io = options.io ?? defaultIO;
  const projectRoot = resolve6(options.projectRoot ?? process.cwd());
  const catalogDir = options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();
  let explicitLang;
  if (options.lang !== void 0) {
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
  let loadedProfile = null;
  try {
    loadedProfile = readProfile(projectRoot, options.profile);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  if (options.profile && !loadedProfile) {
    const langForErr = explicitLang ?? DEFAULT_LANG;
    io.stderr(error(getMessages(langForErr).errors.missingProfile(resolve6(projectRoot, options.profile))));
    return 1;
  }
  const nonInteractive = Boolean(
    options.config || options.yes || options.preset || options.profile || options.discipline || options.level || options.domains || options.modules
  );
  let lang = explicitLang ?? loadedProfile?.lang ?? DEFAULT_LANG;
  let disciplines;
  let activeDomains;
  let selectedModules;
  let presetId = null;
  let outDir;
  let specDir;
  try {
    outDir = normalizeOutDir(options.out ?? loadedProfile?.out_dir ?? "docs/guide");
    specDir = normalizeSpecDir(options.specDir ?? loadedProfile?.spec_dir ?? "docs/spec");
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  if (options.config) {
    const configPath = resolve6(projectRoot, options.config);
    if (!existsSync6(configPath)) {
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
      disciplines = parsedForm.disciplines ?? loadedProfile?.disciplines ?? {
        [preset.config.discipline]: {
          level: preset.config.level,
          mode: preset.config.mode,
          exposure: preset.config.exposure,
          cherry_picks: [...preset.config.cherry_picks]
        }
      };
      activeDomains = parsedForm.domains.length > 0 ? [...parsedForm.domains] : [...preset.config.domains];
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
          const sameDomains = preset.config.domains.length === activeDomains.length && preset.config.domains.every((d) => activeDomains.includes(d));
          const sameMods = preset.config.modules.length === selectedModules.length && preset.config.modules.every((m) => selectedModules.includes(m));
          presetId = sameDomains && sameMods ? preset.config.id : null;
        }
      }
      if (parsedForm.disciplines) {
        disciplines = parsedForm.disciplines;
      } else if (loadedProfile) {
        disciplines = loadedProfile.disciplines;
      } else if (parsedForm.preset && catalog.getPreset(parsedForm.preset)) {
        const preset = catalog.getPreset(parsedForm.preset);
        disciplines = {
          [preset.config.discipline]: {
            level: preset.config.level,
            mode: preset.config.mode,
            exposure: preset.config.exposure,
            cherry_picks: [...preset.config.cherry_picks]
          }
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
            cherry_picks: parseCsv(options.cherryPick)
          }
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
      selectedModules = Array.from(/* @__PURE__ */ new Set([...selectedModules, ...parseCsv(options.modules)]));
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
          cherry_picks: Array.from(/* @__PURE__ */ new Set([...preset.config.cherry_picks, ...extraCp]))
        }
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
        selectedModules = Array.from(/* @__PURE__ */ new Set([...selectedModules, ...parseCsv(options.modules)]));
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
          ...loadedProfile?.disciplines ?? {},
          [discId]: {
            level: parsedLvl.data,
            mode: options.mode ?? loadedProfile?.disciplines[discId]?.mode ?? loadedDisc?.config.levels[parsedLvl.data].default_mode,
            exposure: options.exposure ?? loadedProfile?.disciplines[discId]?.exposure ?? loadedDisc?.config.levels[parsedLvl.data].default_exposure,
            cherry_picks: cliCp.length > 0 ? cliCp : [...loadedProfile?.disciplines[discId]?.cherry_picks ?? []]
          }
        };
      } else if (loadedProfile) {
        disciplines = loadedProfile.disciplines;
      } else {
        disciplines = {
          web: {
            level: "L3",
            mode: options.mode ?? "fullstack",
            exposure: options.exposure,
            cherry_picks: parseCsv(options.cherryPick)
          }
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
          lang === "id" ? "init non-interaktif membutuhkan --config <file>, --preset <id>, --profile <file>, atau --discipline/--level/--domains." : "Non-interactive init requires --config <file>, --preset <id>, --profile <file>, or --discipline/--level/--domains."
        )
      );
      return 1;
    }
  } else {
    const wizardResult = await runWizard(catalog, {
      mode: "init",
      lang,
      initialSelection: loadedProfile ? {
        disciplines: loadedProfile.disciplines,
        outDir: loadedProfile.out_dir,
        specDir: loadedProfile.spec_dir
      } : void 0,
      defaultOutDir: outDir,
      defaultSpecDir: specDir,
      prompts: options.prompts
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
    lang
  });
  if (!resolved.ok) {
    io.stderr(
      [error(messages.errors.resolutionFailed), formatResolutionErrors(resolved.errors)].join("\n")
    );
    return 1;
  }
  const compiled = compileGuides({
    resolved,
    catalogVersion: catalog.version,
    presetId,
    specDir,
    lang
  });
  if (options.dryRun) {
    const coreSet = new Set(resolved.resolvedIds.filter((id) => id.endsWith("/_core")));
    const autoSet = new Set(resolved.autoIncluded.filter((id) => !coreSet.has(id)));
    const lines2 = [
      heading(`${messages.cli.banner} init --dry-run`),
      info(messages.commands.init.dryRunHeader)
    ];
    if (resolved.warnings.length > 0) {
      lines2.push("", warn(`${messages.common.warning}:`), formatResolutionWarnings(resolved.warnings));
    }
    lines2.push(
      "",
      success(
        `${resolved.activeDomains.length} active domain(s), ${resolved.resolvedIds.length} module(s) resolved (${resolved.selected.length} selected, ${resolved.autoIncluded.length} auto-included)`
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
      info(messages.common.dryRun)
    );
    io.stdout(lines2.join("\n"));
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
    generatedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  const agentsResult = writeAgentsMd(projectRoot, {
    projectName: loadedProfile?.project_name ?? basename3(projectRoot),
    lang,
    outDir,
    specDir,
    disciplines: resolved.disciplines,
    domains: resolved.activeDomains,
    domainEffectiveLevels: resolved.domainEffectiveLevels,
    catalogVersion: catalog.version,
    force: Boolean(options.forceAgents)
  });
  const lines = [
    heading(`${messages.cli.banner} init`),
    success(
      `${messages.commands.init.compiled(compiled.length, outDir)} (${writeResult.written.length} written, ${writeResult.unchanged.length} unchanged)`
    ),
    success(`${messages.common.written}: ${manifestPath}`)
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

// cli/src/commands/kickoff.ts
import { existsSync as existsSync7, mkdirSync as mkdirSync4, writeFileSync as writeFileSync4 } from "fs";
import { basename as basename4, dirname as dirname4, resolve as resolve7 } from "path";
function parseListInput2(value) {
  if (!value) {
    return [];
  }
  const arr = Array.isArray(value) ? value : [value];
  return Array.from(
    new Set(
      arr.flatMap((item) => item.split(",")).map((item) => item.trim()).filter((item) => item.length > 0)
    )
  );
}
function parseDomainsCsv2(raw) {
  if (!raw || raw.trim().length === 0) {
    return {};
  }
  const items = parseListInput2(raw);
  const parsedDomains = [];
  for (const item of items) {
    const res = DomainSchema.safeParse(item);
    if (!res.success) {
      return {
        error: `Invalid domain "${item}". Valid domains: ${DOMAINS.join(", ")}`
      };
    }
    if (!parsedDomains.includes(res.data)) {
      parsedDomains.push(res.data);
    }
  }
  return { domains: parsedDomains };
}
function runKickoff(options = {}) {
  const io = options.io ?? defaultIO;
  const projectRoot = resolve7(options.projectRoot ?? process.cwd());
  const workspace = getWorkspacePaths(projectRoot);
  const catalogDir = options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();
  let explicitLang;
  if (options.lang !== void 0) {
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
  let loadedProfile = null;
  try {
    loadedProfile = readProfile(projectRoot, options.profile);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  if (options.profile && !loadedProfile) {
    const langForErr = explicitLang ?? DEFAULT_LANG;
    io.stderr(error(getMessages(langForErr).errors.missingProfile(resolve7(projectRoot, options.profile))));
    return 1;
  }
  const lang = explicitLang ?? loadedProfile?.lang ?? DEFAULT_LANG;
  const messages = getMessages(lang);
  const domainParse = parseDomainsCsv2(options.domains);
  if (domainParse.error) {
    io.stderr(error(domainParse.error));
    return 1;
  }
  let disciplines;
  let presetId = options.preset ?? null;
  let explicitDomains = domainParse.domains;
  if (options.preset) {
    const preset = catalog.getPreset(options.preset);
    if (!preset) {
      io.stderr(error(messages.errors.unknownPreset(options.preset)));
      return 1;
    }
    let presetLevel = preset.config.level;
    if (options.level) {
      const parsedLevel = LevelSchema.safeParse(options.level.toUpperCase());
      if (!parsedLevel.success) {
        io.stderr(error(`Invalid level "${options.level}". Expected one of: L1, L2, L3, L4.`));
        return 1;
      }
      presetLevel = parsedLevel.data;
    }
    const extraCherryPicks = parseListInput2(options.cherryPick);
    const mergedCherryPicks = Array.from(
      /* @__PURE__ */ new Set([...preset.config.cherry_picks, ...extraCherryPicks])
    );
    disciplines = {
      [preset.config.discipline]: {
        level: presetLevel,
        mode: options.mode ?? preset.config.mode,
        exposure: options.exposure ?? preset.config.exposure,
        cherry_picks: mergedCherryPicks
      }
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
    const level = parsedLevel.data;
    const cliCherryPicks = parseListInput2(options.cherryPick);
    const cherryPicks = cliCherryPicks.length > 0 ? cliCherryPicks : [...baseEntry?.cherry_picks ?? []];
    disciplines = {
      ...loadedProfile?.disciplines ?? {},
      [discId]: {
        level,
        mode: options.mode ?? baseEntry?.mode ?? loadedDisc.config.levels[level].default_mode,
        exposure: options.exposure ?? baseEntry?.exposure ?? loadedDisc.config.levels[level].default_exposure,
        cherry_picks: cherryPicks
      }
    };
  } else if (loadedProfile) {
    const cliCherryPicks = parseListInput2(options.cherryPick);
    if (cliCherryPicks.length > 0) {
      const updated = {};
      const entries = Object.entries(loadedProfile.disciplines);
      for (let i = 0; i < entries.length; i += 1) {
        const [id, entry] = entries[i];
        updated[id] = i === 0 ? {
          ...entry,
          cherry_picks: Array.from(/* @__PURE__ */ new Set([...entry.cherry_picks, ...cliCherryPicks]))
        } : entry;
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
            `Cherry-pick "${cpId}" (${bundle.from_level}) is only allowed on base level(s) ${bundle.allowed_base_levels.join(", ")}, not ${entry.level}.`
          )
        );
        return 1;
      }
    }
  }
  let outDir;
  let specDir;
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
  const effectiveProfile = {
    schema_version: 1,
    lang,
    project_name: loadedProfile?.project_name ?? basename4(projectRoot),
    summary: loadedProfile?.summary ?? "",
    disciplines: Object.fromEntries(
      Object.entries(disciplines).map(([id, entry]) => [
        id,
        {
          level: entry.level,
          ...entry.mode ? { mode: entry.mode } : {},
          ...entry.exposure ? { exposure: entry.exposure } : {},
          cherry_picks: [...entry.cherry_picks ?? []]
        }
      ])
    ),
    out_dir: outDir,
    spec_dir: specDir
  };
  const includeForm = !options.checklistOnly;
  const includeSpecTemplates = !options.checklistOnly && !options.noSpecTemplates;
  const checklistPath = workspace.specChecklistPath;
  const formPath = workspace.playbookFormPath;
  let checklistContent;
  let formContent = null;
  try {
    checklistContent = generateSpecChecklist(catalog, {
      profile: effectiveProfile,
      domains: activeDomains,
      lang,
      specDir,
      outDir
    });
    if (includeForm) {
      formContent = generateMarkdownForm(catalog, {
        profile: effectiveProfile,
        domains: activeDomains,
        presetId,
        lang,
        specDir,
        outDir
      });
    }
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  const lines = [
    heading(`${messages.cli.banner} kickoff`),
    info(messages.commands.kickoff.summary(primaryDiscipline, highestLevel))
  ];
  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);
  for (const w of warnings) {
    lines.push(warn(w.message));
  }
  mkdirSync4(dirname4(checklistPath), { recursive: true });
  if (existsSync7(checklistPath) && !options.force) {
    lines.push(info(`${messages.common.skippedExisting}: ${checklistPath}`));
  } else {
    writeFileSync4(checklistPath, checklistContent, "utf8");
    lines.push(success(`${messages.common.written}: ${checklistPath}`));
  }
  if (includeForm && formContent !== null) {
    if (existsSync7(formPath) && !options.force) {
      lines.push(info(`${messages.common.skippedExisting}: ${formPath}`));
    } else {
      writeFileSync4(formPath, formContent, "utf8");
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
        force: Boolean(options.force)
      });
      if (specResult.created.length > 0) {
        lines.push(
          success(
            lang === "id" ? `Membuat ${specResult.created.length} file template SPEC di ${specDir}/` : `Created ${specResult.created.length} SPEC template file(s) in ${specDir}/`
          )
        );
      }
      if (specResult.overwritten.length > 0) {
        lines.push(
          warn(
            lang === "id" ? `Menimpa ${specResult.overwritten.length} file SPEC (--force)` : `Overwrote ${specResult.overwritten.length} SPEC file(s) (--force)`
          )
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

// cli/src/commands/list.ts
function runList(options = {}) {
  const io = options.io ?? defaultIO;
  let lang;
  try {
    lang = parseLang(options.lang, DEFAULT_LANG);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  const messages = getMessages(lang);
  let filterDomain;
  if (options.domain !== void 0) {
    const parsed = ModuleDomainSchema.safeParse(options.domain);
    if (!parsed.success) {
      io.stderr(
        error(
          `Invalid domain "${options.domain}". Valid values: ${MODULE_DOMAINS.join(", ")}`
        )
      );
      return 1;
    }
    filterDomain = parsed.data;
  }
  let filterLevel;
  if (options.level !== void 0) {
    const parsed = LevelSchema.safeParse(options.level.toUpperCase());
    if (!parsed.success) {
      io.stderr(error(`Invalid level "${options.level}". Valid values: ${LEVELS.join(", ")}`));
      return 1;
    }
    filterLevel = parsed.data;
  }
  const catalogDir = options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();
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
  const disciplines = options.discipline ? catalog.disciplines.filter((d) => d.config.id === options.discipline) : [...catalog.disciplines];
  const presets = catalog.presets.filter((p) => {
    if (options.discipline && p.config.discipline !== options.discipline) return false;
    if (filterLevel && p.config.level !== filterLevel) return false;
    return true;
  });
  const modules = catalog.modules.filter((m) => {
    if (filterDomain && m.frontmatter.domain !== filterDomain) return false;
    if (options.discipline && !m.frontmatter.disciplines.includes("shared") && !m.frontmatter.disciplines.includes(options.discipline)) {
      return false;
    }
    if (filterLevel && !isLevelInRange(filterLevel, m.frontmatter.min_level, m.frontmatter.max_level)) {
      return false;
    }
    return true;
  });
  const cherryPicks = disciplines.flatMap(
    (d) => (d.capabilities?.capabilities ?? []).filter((cp) => !filterLevel || cp.allowed_base_levels.includes(filterLevel)).map((cp) => ({
      discipline: d.config.id,
      ...cp
    }))
  );
  if (options.json) {
    const presetPayload = presets.map((p) => ({
      id: p.config.id,
      discipline: p.config.discipline,
      level: p.config.level,
      title: pickText(p.config.title, lang),
      description: pickText(p.config.description, lang),
      domains: p.config.domains
    }));
    io.stdout(
      JSON.stringify(
        options.presets ? {
          catalogVersion: catalog.version,
          lang,
          presets: presetPayload
        } : {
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
              spec_files: d.config.levels[lvl].spec_files
            }))
          })),
          cherryPicks: cherryPicks.map((cp) => ({
            id: cp.id,
            discipline: cp.discipline,
            title: pickText(cp.title, lang),
            from_level: cp.from_level,
            allowed_base_levels: cp.allowed_base_levels
          })),
          presets: presetPayload,
          modules: modules.map((m) => ({
            ...m.frontmatter,
            targets: m.fragments.map((f) => f.target)
          }))
        },
        null,
        2
      )
    );
    return 0;
  }
  const lines = [];
  if (options.presets) {
    lines.push(heading(`${messages.commands.list.presetsHeader} (${presets.length})`));
    if (presets.length === 0) {
      lines.push(`  ${dim("(none)")}`);
    } else {
      for (const preset of presets) {
        lines.push(
          `  \u2022 ${subheading(preset.config.id)} [${preset.config.discipline}/${preset.config.level}] - ${pickText(preset.config.title, lang)}`
        );
        lines.push(
          `    ${dim(pickText(preset.config.description, lang))} [${preset.config.domains.join(", ")}]`
        );
      }
    }
    io.stdout(lines.join("\n"));
    return 0;
  }
  lines.push(heading(`${messages.commands.list.disciplinesHeader} (${disciplines.length})`));
  for (const disc of disciplines) {
    lines.push(`  \u2022 ${subheading(disc.config.id)} - ${pickText(disc.config.name, lang)}`);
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
        `  \u2022 ${subheading(cp.id)} [${cp.discipline} ${cp.from_level} -> ${cp.allowed_base_levels.join(",")}] - ${pickText(cp.title, lang)}`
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
        `  \u2022 ${subheading(preset.config.id)} [${preset.config.discipline}/${preset.config.level}] - ${pickText(preset.config.title, lang)}`
      );
      lines.push(
        `    ${dim(pickText(preset.config.description, lang))} [${preset.config.domains.join(", ")}]`
      );
    }
  }
  lines.push("");
  lines.push(heading(`${messages.commands.list.modulesHeader} (${modules.length})`));
  const targetDomains = filterDomain ? [filterDomain] : MODULE_DOMAINS;
  for (const domain of targetDomains) {
    const domainMods = modules.filter((m) => m.frontmatter.domain === domain);
    if (domainMods.length === 0) {
      continue;
    }
    lines.push(`
${subheading(domain.toUpperCase())}`);
    const groups = Array.from(new Set(domainMods.map((m) => m.frontmatter.group)));
    for (const group of groups) {
      const groupMods = domainMods.filter((m) => m.frontmatter.group === group);
      lines.push(`  [${group}]`);
      for (const mod of groupMods) {
        const lvlRange = mod.frontmatter.max_level === "L4" ? `${mod.frontmatter.min_level}+` : `${mod.frontmatter.min_level}..${mod.frontmatter.max_level}`;
        lines.push(`    \u2022 ${mod.frontmatter.id} ${dim(`(${mod.frontmatter.title} | ${lvlRange})`)}`);
      }
    }
  }
  io.stdout(lines.join("\n"));
  return 0;
}

// cli/src/commands/reconfigure.ts
import { mkdirSync as mkdirSync5, writeFileSync as writeFileSync5 } from "fs";
import { basename as basename5, dirname as dirname5, resolve as resolve8 } from "path";
function cloneDisciplines(input) {
  const out = {};
  for (const [id, entry] of Object.entries(input)) {
    out[id] = {
      level: entry.level,
      ...entry.mode ? { mode: entry.mode } : {},
      ...entry.exposure ? { exposure: entry.exposure } : {},
      cherry_picks: [...entry.cherry_picks]
    };
  }
  return out;
}
async function runReconfigure(options = {}) {
  const io = options.io ?? defaultIO;
  const projectRoot = resolve8(options.projectRoot ?? process.cwd());
  const workspace = getWorkspacePaths(projectRoot);
  const catalogDir = options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();
  let explicitLang;
  if (options.lang !== void 0) {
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
  let existingProfile = null;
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
  const prevLang = manifest.lang ?? existingProfile?.lang ?? DEFAULT_LANG;
  const nextLang = explicitLang ?? prevLang;
  const messages = getMessages(nextLang);
  const hasCherryPickFlag = parseCsv(options.cherryPick).length > 0 || parseCsv(options.removeCherryPick).length > 0;
  const nonInteractive = Boolean(
    options.yes || options.add || options.remove || options.domains || options.level || options.mode || options.exposure || hasCherryPickFlag || options.out || options.specDir || options.lang || options.forceAgents
  );
  let nextDisciplines = cloneDisciplines(manifest.disciplines);
  let nextDomains = [...manifest.domains];
  let nextSelected = [...manifest.selected];
  let nextOutDir = normalizeOutDir(manifest.outDir);
  let nextSpecDir = normalizeSpecDir(manifest.specDir);
  let nextPreset = manifest.preset;
  const prevHighestLevel = getHighestProfileLevel(manifest.disciplines);
  const primaryDiscipline = options.discipline ?? Object.keys(nextDisciplines).sort((a, b) => a.localeCompare(b, "en"))[0] ?? "web";
  let levelUpgradedFrom = null;
  let levelChanged = false;
  let cherryPicksChanged = false;
  if (nonInteractive) {
    const targetDisc = nextDisciplines[primaryDiscipline];
    const loadedDisc = catalog.getDiscipline(primaryDiscipline);
    if (!loadedDisc) {
      io.stderr(error(messages.errors.unknownDiscipline(primaryDiscipline)));
      return 1;
    }
    const baseEntry = targetDisc ?? {
      level: prevHighestLevel,
      cherry_picks: []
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
      const matchedMode = baseEntry.mode ? loadedDisc.config.modes.find((m) => m.id === baseEntry.mode) : void 0;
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
      const removedCpIds = [];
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
      if (removedCpIds.length > 0) {
        const remainingUnlockedDomains = /* @__PURE__ */ new Set();
        for (const activeCpId of baseEntry.cherry_picks) {
          const activeBundle = catalog.getCapabilityBundle(primaryDiscipline, activeCpId);
          if (!activeBundle) continue;
          for (const dom of activeBundle.unlock_domains) {
            remainingUnlockedDomains.add(dom);
          }
        }
        const nativeDomains = /* @__PURE__ */ new Set([
          ...loadedDisc.config.levels[baseEntry.level].active_domains,
          ...loadedDisc.config.levels[baseEntry.level].conditional_domains
        ]);
        const domainsToPrune = /* @__PURE__ */ new Set();
        const modulesToPrune = /* @__PURE__ */ new Set();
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
      const activeSet = new Set(nextDomains);
      nextSelected = nextSelected.filter((id) => {
        const mod = catalog.getModule(id);
        return !mod || mod.frontmatter.domain === "bridge" || activeSet.has(mod.frontmatter.domain);
      });
      nextPreset = null;
    } else if (levelUpgradedFrom !== null || cherryPicksChanged) {
      const derived = deriveProfileDomains(catalog, nextDisciplines);
      const merged = /* @__PURE__ */ new Set([...nextDomains, ...derived]);
      nextDomains = DOMAINS.filter((d) => merged.has(d));
    }
    const toRemove = new Set(parseCsv(options.remove));
    if (toRemove.size > 0) {
      nextSelected = nextSelected.filter((id) => !toRemove.has(id));
      nextPreset = null;
    }
    const toAdd = parseCsv(options.add);
    if (toAdd.length > 0) {
      nextSelected = Array.from(/* @__PURE__ */ new Set([...nextSelected, ...toAdd]));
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
        specDir: manifest.specDir
      },
      prompts: options.prompts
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
    lang: nextLang
  });
  if (!resolved.ok) {
    io.stderr(
      [error(messages.errors.resolutionFailed), formatResolutionErrors(resolved.errors)].join("\n")
    );
    return 1;
  }
  const compiled = compileGuides({
    resolved,
    catalogVersion: catalog.version,
    presetId: nextPreset,
    specDir: nextSpecDir,
    lang: nextLang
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
    generatedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  const nextHighestLevel = getHighestProfileLevel(resolved.disciplines);
  const langChanged = nextLang !== prevLang;
  const prevDomainKey = DOMAINS.filter((d) => manifest.domains.includes(d)).join(",");
  const nextDomainKey = DOMAINS.filter((d) => resolved.activeDomains.includes(d)).join(",");
  const domainsChanged = prevDomainKey !== nextDomainKey;
  const outDirChanged = normalizeOutDir(manifest.outDir) !== nextOutDir;
  const updatedProfile = {
    schema_version: 1,
    lang: nextLang,
    project_name: existingProfile?.project_name ?? basename5(projectRoot),
    summary: existingProfile?.summary ?? "",
    disciplines: resolved.disciplines,
    out_dir: nextOutDir,
    spec_dir: nextSpecDir
  };
  const lines = [heading(`${messages.cli.banner} reconfigure`)];
  if (levelUpgradedFrom !== null) {
    lines.push(success(messages.commands.reconfigure.levelUpgraded(levelUpgradedFrom, nextHighestLevel)));
  }
  const shouldSyncWorkflowArtifacts = existingProfile !== null || levelChanged || cherryPicksChanged || domainsChanged || langChanged;
  if (shouldSyncWorkflowArtifacts) {
    const profilePath = writeProfile(projectRoot, updatedProfile);
    lines.push(success(`${messages.common.updated}: ${profilePath}`));
    const checklistContent = generateSpecChecklist(catalog, {
      profile: updatedProfile,
      domains: resolved.activeDomains,
      lang: nextLang,
      specDir: nextSpecDir,
      outDir: nextOutDir
    });
    mkdirSync5(dirname5(workspace.specChecklistPath), { recursive: true });
    writeFileSync5(workspace.specChecklistPath, checklistContent, "utf8");
    lines.push(success(`${messages.common.updated}: ${workspace.specChecklistPath}`));
    const formContent = generateMarkdownForm(catalog, {
      profile: updatedProfile,
      domains: resolved.activeDomains,
      selectedModules: resolved.selected,
      presetId: nextPreset,
      lang: nextLang,
      specDir: nextSpecDir,
      outDir: nextOutDir
    });
    writeFileSync5(workspace.playbookFormPath, formContent, "utf8");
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
      force: false
    });
    if (specResult.created.length > 0) {
      lines.push(
        success(
          nextLang === "id" ? `Membuat ${specResult.created.length} file SPEC baru di ${nextSpecDir}/` : `Scaffolded ${specResult.created.length} newly required SPEC file(s) in ${nextSpecDir}/`
        )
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
      `${messages.commands.reconfigure.recompiled(compiled.length, nextOutDir)} (${writeResult.written.length} updated, ${writeResult.unchanged.length} unchanged)`
    ),
    success(`${messages.common.updated}: ${manifestPath}`)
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
      force: true
    });
    lines.push(warn(`${messages.common.updated}: ${agentsResult.path} (--force-agents)`));
  } else if (levelChanged || domainsChanged || outDirChanged || langChanged) {
    const hint = nextLang === "id" ? `Tambahkan baris routing SPEC/GUIDE baru untuk level ${nextHighestLevel} (${resolved.activeDomains.join(", ")}).` : `Add new SPEC/GUIDE routing rows for level ${nextHighestLevel} (${resolved.activeDomains.join(", ")}).`;
    lines.push(warn(messages.warnings.agentsMdUntouched(hint)));
  } else {
    lines.push(info(messages.commands.update.untouchedNote));
  }
  io.stdout(lines.join("\n"));
  return 0;
}

// cli/src/core/discovery-guide.ts
import { existsSync as existsSync8, mkdirSync as mkdirSync6, readFileSync as readFileSync7, writeFileSync as writeFileSync6 } from "fs";
import { dirname as dirname6, join as join5, resolve as resolve9 } from "path";
function selectLanguageSection2(template, lang) {
  const langBlockRe = /<!--\s*lang:\s*(en|id)\s*-->([\s\S]*?)<!--\s*\/lang\s*-->/g;
  const blocks = /* @__PURE__ */ new Map();
  let match;
  while ((match = langBlockRe.exec(template)) !== null) {
    blocks.set(match[1], match[2].trim());
  }
  if (blocks.size === 0) {
    return template.trim();
  }
  const selected = blocks.get(lang) ?? blocks.get(DEFAULT_LANG);
  if (!selected) {
    throw new Error(`Discovery template does not contain a section for language "${lang}"`);
  }
  return selected;
}
function renderDisciplineLevelTable(disc, lang) {
  const name = pickText(disc.config.name, lang);
  const description = pickText(disc.config.description, lang);
  const lines = [
    `#### ${name} (\`${disc.config.id}\`)`,
    "",
    description,
    ""
  ];
  if (disc.config.modes.length > 0) {
    const modePrefix = lang === "id" ? "Mode tersedia" : "Available modes";
    const modeItems = disc.config.modes.map(
      (mode) => `\`${mode.id}\` (${mode.min_level}${mode.max_level !== mode.min_level ? `-${mode.max_level}` : ""}: ${pickText(mode.label, lang)})`
    ).join(", ");
    lines.push(`- ${modePrefix}: ${modeItems}`);
  }
  if (disc.config.exposures.length > 0) {
    const expPrefix = lang === "id" ? "Profil paparan (L3+)" : "Exposure profiles (L3+)";
    const expItems = disc.config.exposures.map((exp) => `\`${exp.id}\` (${pickText(exp.label, lang)})`).join(", ");
    lines.push(`- ${expPrefix}: ${expItems}`);
  }
  lines.push("");
  if (lang === "id") {
    lines.push("| Level | Definisi Ringkas | Termasuk Default | Batas Keras (Perlu Cherry-Pick / Naik Level) | Dokumen SPEC |");
  } else {
    lines.push("| Level | Binding Summary | Included by Default | Hard Boundaries (Cherry-Pick or Upgrade) | SPEC Documents |");
  }
  lines.push("|---|---|---|---|---|");
  for (const level of LEVELS) {
    const def = disc.config.levels[level];
    const title = pickText(def.title, lang);
    const summary = pickText(def.summary, lang);
    const included = def.included[lang].join("; ");
    const boundaries = def.hard_boundaries[lang].join("; ");
    const specList = def.spec_files.map((f) => `\`${f}\``).join(", ");
    const adrNote = def.requires_adr_dir ? " + `docs/adr/`" : "";
    lines.push(`| **${level}** (${title}) | ${summary} | ${included} | ${boundaries} | ${specList}${adrNote} |`);
  }
  return lines.join("\n");
}
function renderCherryPickSection(catalog, lang) {
  const blocks = [];
  for (const disc of catalog.disciplines) {
    const caps = disc.capabilities;
    if (!caps || caps.capabilities.length === 0) {
      continue;
    }
    const discName = pickText(disc.config.name, lang);
    const threshold = caps.guardrail.warning_threshold;
    const lines = [
      `#### ${discName} (\`${disc.config.id}\`)`,
      "",
      lang === "id" ? `Guardrail: memilih >= ${threshold} cherry-pick dari level \`L(n+1)\` memicu peringatan rekomendasi naik ke Base Level \`L(n+1)\`.` : `Guardrail: selecting >= ${threshold} cherry-picks from level \`L(n+1)\` triggers a recommendation to upgrade Base Level to \`L(n+1)\`.`,
      ""
    ];
    if (lang === "id") {
      lines.push("| Cherry-Pick ID | Dari -> Base | Manfaat & Mengapa Ini Penting |");
    } else {
      lines.push("| Cherry-Pick ID | From -> Base | Purpose & Why This Matters |");
    }
    lines.push("|---|---|---|");
    for (const bundle of caps.capabilities) {
      const bases = bundle.allowed_base_levels.join(", ");
      const title = pickText(bundle.title, lang);
      const desc = pickText(bundle.description, lang);
      const why = pickText(bundle.why_it_matters, lang);
      lines.push(`| \`${bundle.id}\` (${title}) | ${bundle.from_level} -> ${bases} | ${desc} ${why} |`);
    }
    blocks.push(lines.join("\n"));
  }
  if (blocks.length === 0) {
    return lang === "id" ? "*(Belum ada kemampuan cherry-pick terdaftar pada katalog ini.)*" : "*(No cherry-pick capabilities are registered in this catalog.)*";
  }
  return blocks.join("\n\n");
}
function generateDiscoveryGuide(catalog, options = {}) {
  const lang = options.lang ?? DEFAULT_LANG;
  const templatePath = options.templatePath ?? join5(getPackagePaths().templatesDir, "DISCOVERY_GUIDE.md.tmpl");
  const rawTemplate = readFileSync7(templatePath, "utf8").replace(/\r\n/g, "\n");
  const template = selectLanguageSection2(rawTemplate, lang);
  const availableDisciplines = catalog.disciplines.length > 0 ? catalog.disciplines.map((disc) => `\`${disc.config.id}\` (${pickText(disc.config.name, lang)})`).join(", ") : lang === "id" ? "belum ada disiplin terdaftar" : "no disciplines registered";
  const disciplineTables = catalog.disciplines.length > 0 ? catalog.disciplines.map((disc) => renderDisciplineLevelTable(disc, lang)).join("\n\n") : lang === "id" ? "*(Belum ada definisi disiplin di katalog ini.)*" : "*(No discipline definitions found in this catalog.)*";
  const cherryPickSection = renderCherryPickSection(catalog, lang);
  const replacements = {
    "{{CATALOG_VERSION}}": catalog.version,
    "{{LANG}}": lang,
    "{{AVAILABLE_DISCIPLINES}}": availableDisciplines,
    "{{DISCIPLINE_LEVEL_TABLES}}": disciplineTables,
    "{{CHERRY_PICK_SECTION}}": cherryPickSection
  };
  let rendered = template;
  for (const [token, value] of Object.entries(replacements)) {
    rendered = rendered.split(token).join(value);
  }
  return rendered.endsWith("\n") ? rendered : `${rendered}
`;
}
function writeDiscoveryGuide(projectRoot, catalog, options = {}) {
  const { discoveryGuidePath } = getWorkspacePaths(resolve9(projectRoot));
  const existed = existsSync8(discoveryGuidePath);
  if (existed && !options.force) {
    return { path: discoveryGuidePath, status: "skipped" };
  }
  const content = generateDiscoveryGuide(catalog, options);
  mkdirSync6(dirname6(discoveryGuidePath), { recursive: true });
  writeFileSync6(discoveryGuidePath, content, "utf8");
  return {
    path: discoveryGuidePath,
    status: existed ? "overwritten" : "created"
  };
}

// cli/src/commands/start.ts
function runStart(options = {}) {
  const io = options.io ?? defaultIO;
  const projectRoot = options.projectRoot ?? process.cwd();
  let lang;
  try {
    lang = parseLang(options.lang, DEFAULT_LANG);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  const messages = getMessages(lang);
  const catalogDir = options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();
  let catalog;
  try {
    catalog = loadCatalog(catalogDir);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  const result = writeDiscoveryGuide(projectRoot, catalog, {
    lang,
    force: Boolean(options.force)
  });
  if (result.status === "skipped") {
    io.stdout(
      [
        heading(`${messages.cli.banner} start`),
        warn(`${messages.common.skippedExisting}: ${result.path}`),
        info(
          lang === "id" ? "Gunakan --force jika ingin membuat ulang .playbook/DISCOVERY_GUIDE.md." : "Pass --force if you want to regenerate .playbook/DISCOVERY_GUIDE.md."
        ),
        info(messages.commands.start.nextStepHint)
      ].join("\n")
    );
    return 0;
  }
  io.stdout(
    [
      heading(`${messages.cli.banner} start`),
      success(messages.commands.start.created(result.path)),
      ...result.status === "overwritten" ? [warn(lang === "id" ? "Menimpa file sebelumnya (--force)." : "Overwrote existing file (--force).")] : [],
      "",
      info(`${messages.common.nextSteps}:`),
      `  ${messages.commands.start.nextStepHint}`
    ].join("\n")
  );
  return 0;
}

// cli/src/commands/update.ts
import { resolve as resolve10 } from "path";
function runUpdate(options = {}) {
  const io = options.io ?? defaultIO;
  const projectRoot = resolve10(options.projectRoot ?? process.cwd());
  const workspace = getWorkspacePaths(projectRoot);
  const catalogDir = options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();
  let explicitLang;
  if (options.lang !== void 0) {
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
  const lang = explicitLang ?? manifest.lang ?? profile?.lang ?? DEFAULT_LANG;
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
    lang
  });
  if (!resolved.ok) {
    io.stderr(
      [error(messages.errors.resolutionFailed), formatResolutionErrors(resolved.errors)].join("\n")
    );
    return 1;
  }
  const compiled = compileGuides({
    resolved,
    catalogVersion: catalog.version,
    presetId: manifest.preset,
    specDir: manifest.specDir,
    lang
  });
  const writeResult = writeGeneratedGuides(projectRoot, manifest.outDir, compiled);
  const manifestPath = writeManifest(projectRoot, {
    ...manifest,
    catalogVersion: catalog.version,
    lang,
    domains: resolved.activeDomains,
    resolved: resolved.resolvedIds,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  const lines = [
    heading(`${messages.cli.banner} update`),
    success(
      `${messages.commands.update.updated(compiled.length, manifest.outDir)} (${writeResult.written.length} updated, ${writeResult.unchanged.length} unchanged)`
    ),
    success(`${messages.common.updated}: ${manifestPath} (v${catalog.version})`)
  ];
  if (resolved.warnings.length > 0) {
    lines.push(formatResolutionWarnings(resolved.warnings));
  }
  lines.push(info(messages.commands.update.untouchedNote));
  io.stdout(lines.join("\n"));
  return 0;
}

// cli/src/core/validator.ts
import { existsSync as existsSync9, readFileSync as readFileSync8, readdirSync as readdirSync2 } from "fs";
import { join as join6, resolve as resolve11 } from "path";
import yaml5 from "js-yaml";
var CONTEXT_LEAK_PATTERNS = [
  { label: "@tryout/", regex: /@tryout\//i },
  { label: "siswa@tryout", regex: /siswa@tryout/i },
  { label: "biru-langit", regex: /biru-langit/i },
  { label: "guru.domain.com", regex: /guru\.domain\.com/i }
];
function compareText5(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function formatZodIssues3(issues) {
  return issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ");
}
function collectFiles2(dir, predicate) {
  if (!existsSync9(dir)) {
    return [];
  }
  const entries = readdirSync2(dir, { withFileTypes: true }).sort(
    (a, b) => compareText5(a.name, b.name)
  );
  const results = [];
  for (const entry of entries) {
    const fullPath = join6(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles2(fullPath, predicate));
    } else if (entry.isFile() && predicate(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}
function findYamlPath2(dir, baseName) {
  const yamlPath = join6(dir, `${baseName}.yaml`);
  if (existsSync9(yamlPath)) return yamlPath;
  const ymlPath = join6(dir, `${baseName}.yml`);
  if (existsSync9(ymlPath)) return ymlPath;
  return null;
}
function scanContextLeakage(filePath, errors) {
  const lines = readFileSync8(filePath, "utf8").replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const pattern of CONTEXT_LEAK_PATTERNS) {
      if (pattern.regex.test(line)) {
        errors.push({
          severity: "error",
          code: "context_leakage",
          filePath,
          message: `Line ${i + 1}: forbidden project-specific keyword "${pattern.label}" detected`
        });
      }
    }
  }
}
function detectGlobalAutoIncludeCycles(moduleMap, errors) {
  const state = /* @__PURE__ */ new Map();
  const stack = [];
  const reportedCycles = /* @__PURE__ */ new Set();
  function dfs(id) {
    state.set(id, 1);
    stack.push(id);
    const mod = moduleMap.get(id);
    if (mod) {
      for (const nextId of mod.frontmatter.auto_include) {
        if (!moduleMap.has(nextId)) {
          continue;
        }
        const nextState = state.get(nextId) ?? 0;
        if (nextState === 1) {
          const cycleStart = stack.indexOf(nextId);
          const cyclePath = [...stack.slice(cycleStart), nextId];
          const canonicalKey = [...cyclePath.slice(0, -1)].sort(compareText5).join("|");
          if (!reportedCycles.has(canonicalKey)) {
            reportedCycles.add(canonicalKey);
            errors.push({
              severity: "error",
              code: "auto_include_cycle",
              filePath: mod.filePath,
              message: `Circular auto_include detected: ${cyclePath.join(" -> ")}`
            });
          }
        } else if (nextState === 0) {
          dfs(nextId);
        }
      }
    }
    stack.pop();
    state.set(id, 2);
  }
  for (const id of Array.from(moduleMap.keys()).sort(compareText5)) {
    if ((state.get(id) ?? 0) === 0) {
      dfs(id);
    }
  }
}
function validateSpecTemplateParity(disc, errors, warnings) {
  const specRoot = disc.specTemplatesDir;
  const requiredTemplates = /* @__PURE__ */ new Set();
  for (const level of LEVELS) {
    for (const specFile of disc.config.levels[level].spec_files) {
      if (level === "L2" && specFile === PROJECT_SPEC_FILENAME) {
        requiredTemplates.add(PROJECT_SPEC_L2_TEMPLATE);
      } else {
        requiredTemplates.add(`${specFile}.tmpl`);
      }
    }
  }
  const capabilitySpecFiles = /* @__PURE__ */ new Set();
  for (const bundle of disc.capabilities?.capabilities ?? []) {
    for (const specFile of bundle.unlock_spec_files) {
      capabilitySpecFiles.add(`${specFile}.tmpl`);
      requiredTemplates.add(`${specFile}.tmpl`);
    }
  }
  if (!existsSync9(specRoot)) {
    if (capabilitySpecFiles.size > 0) {
      errors.push({
        severity: "error",
        code: "missing_spec_templates",
        filePath: specRoot,
        message: `Discipline "${disc.config.id}" unlocks SPEC files via capabilities.yaml, but templates/spec/ directory does not exist`
      });
    } else {
      warnings.push({
        severity: "warning",
        code: "missing_spec_templates_dir",
        filePath: specRoot,
        message: `Discipline "${disc.config.id}" does not define templates/spec/ directory`
      });
    }
    return;
  }
  const enDir = join6(specRoot, "en");
  const idDir = join6(specRoot, "id");
  if (!existsSync9(enDir)) {
    errors.push({
      severity: "error",
      code: "missing_spec_lang_dir",
      filePath: enDir,
      message: `Missing English SPEC templates directory for discipline "${disc.config.id}"`
    });
  }
  if (!existsSync9(idDir)) {
    errors.push({
      severity: "error",
      code: "missing_spec_lang_dir",
      filePath: idDir,
      message: `Missing Indonesian SPEC templates directory for discipline "${disc.config.id}"`
    });
  }
  if (!existsSync9(enDir) || !existsSync9(idDir)) {
    return;
  }
  const enFiles = new Set(
    readdirSync2(enDir, { withFileTypes: true }).filter((entry) => entry.isFile() && entry.name.endsWith(".tmpl")).map((entry) => entry.name)
  );
  const idFiles = new Set(
    readdirSync2(idDir, { withFileTypes: true }).filter((entry) => entry.isFile() && entry.name.endsWith(".tmpl")).map((entry) => entry.name)
  );
  for (const name of Array.from(enFiles).sort(compareText5)) {
    if (!idFiles.has(name)) {
      errors.push({
        severity: "error",
        code: "spec_template_parity",
        filePath: join6(idDir, name),
        message: `Indonesian SPEC template "${name}" is missing (present in en/ for discipline "${disc.config.id}")`
      });
    }
  }
  for (const name of Array.from(idFiles).sort(compareText5)) {
    if (!enFiles.has(name)) {
      errors.push({
        severity: "error",
        code: "spec_template_parity",
        filePath: join6(enDir, name),
        message: `English SPEC template "${name}" is missing (present in id/ for discipline "${disc.config.id}")`
      });
    }
  }
  for (const templateName of Array.from(requiredTemplates).sort(compareText5)) {
    if (!enFiles.has(templateName)) {
      errors.push({
        severity: "error",
        code: "missing_required_spec_template",
        filePath: join6(enDir, templateName),
        message: `Required English SPEC template "${templateName}" is missing for discipline "${disc.config.id}"`
      });
    }
    if (!idFiles.has(templateName)) {
      errors.push({
        severity: "error",
        code: "missing_required_spec_template",
        filePath: join6(idDir, templateName),
        message: `Required Indonesian SPEC template "${templateName}" is missing for discipline "${disc.config.id}"`
      });
    }
  }
}
function validateCatalog(target) {
  const resolvedRoot = resolve11(typeof target === "string" ? target : target.rootDir);
  const errors = [];
  const warnings = [];
  if (!existsSync9(resolvedRoot)) {
    errors.push({
      severity: "error",
      code: "missing_root",
      filePath: resolvedRoot,
      message: `Catalog root directory does not exist: ${resolvedRoot}`
    });
    return {
      ok: false,
      rootDir: resolvedRoot,
      disciplineCount: 0,
      moduleCount: 0,
      presetCount: 0,
      errors,
      warnings
    };
  }
  const templateFiles = collectFiles2(
    join6(resolvedRoot, "templates"),
    (name) => name.endsWith(".tmpl") || name.endsWith(".md")
  );
  for (const filePath of templateFiles) {
    scanContextLeakage(filePath, errors);
  }
  const moduleFiles = collectFiles2(join6(resolvedRoot, "modules"), (name) => name.endsWith(".md"));
  const moduleMap = /* @__PURE__ */ new Map();
  for (const filePath of moduleFiles) {
    scanContextLeakage(filePath, errors);
    try {
      const mod = parseModuleFile(filePath);
      const existing = moduleMap.get(mod.frontmatter.id);
      if (existing) {
        errors.push({
          severity: "error",
          code: "duplicate_module_id",
          filePath,
          message: `Duplicate module ID "${mod.frontmatter.id}" (also defined in ${existing.filePath})`
        });
        continue;
      }
      moduleMap.set(mod.frontmatter.id, mod);
      for (const fragment of mod.fragments) {
        if (fragment.checklist.length === 0) {
          errors.push({
            severity: "error",
            code: "empty_checklist",
            filePath,
            message: `Module "${mod.frontmatter.id}" (target: ${fragment.target}) has no checklist items`
          });
        }
      }
    } catch (err) {
      errors.push({
        severity: "error",
        code: "invalid_module",
        filePath,
        message: err instanceof Error ? err.message : String(err)
      });
    }
  }
  const disciplinesRoot = join6(resolvedRoot, "disciplines");
  const disciplineMap = /* @__PURE__ */ new Map();
  const presetMap = /* @__PURE__ */ new Map();
  if (existsSync9(disciplinesRoot)) {
    const discEntries = readdirSync2(disciplinesRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).sort((a, b) => compareText5(a.name, b.name));
    for (const entry of discEntries) {
      const discDir = join6(disciplinesRoot, entry.name);
      const discFilePath = findYamlPath2(discDir, "discipline");
      if (!discFilePath) {
        errors.push({
          severity: "error",
          code: "missing_discipline_config",
          filePath: discDir,
          message: `Discipline directory "${entry.name}" is missing discipline.yaml`
        });
        continue;
      }
      scanContextLeakage(discFilePath, errors);
      let discConfig;
      try {
        const raw = yaml5.load(readFileSync8(discFilePath, "utf8"));
        const parsed = DisciplineConfigSchema.safeParse(raw);
        if (!parsed.success) {
          errors.push({
            severity: "error",
            code: "invalid_discipline",
            filePath: discFilePath,
            message: `Invalid discipline config: ${formatZodIssues3(parsed.error.issues)}`
          });
          continue;
        }
        if (parsed.data.id !== entry.name) {
          errors.push({
            severity: "error",
            code: "discipline_id_mismatch",
            filePath: discFilePath,
            message: `Discipline ID "${parsed.data.id}" does not match directory name "${entry.name}"`
          });
        }
        discConfig = parsed.data;
      } catch (err) {
        errors.push({
          severity: "error",
          code: "invalid_discipline",
          filePath: discFilePath,
          message: err instanceof Error ? err.message : String(err)
        });
        continue;
      }
      const modeIds = new Set(discConfig.modes.map((m) => m.id));
      const exposureIds = new Set(discConfig.exposures.map((e) => e.id));
      for (const level of LEVELS) {
        const levelDef = discConfig.levels[level];
        if (levelDef.default_mode && modeIds.size > 0 && !modeIds.has(levelDef.default_mode)) {
          errors.push({
            severity: "error",
            code: "invalid_discipline_ref",
            filePath: discFilePath,
            message: `Level ${level} default_mode "${levelDef.default_mode}" is not declared in modes`
          });
        }
        if (levelDef.default_exposure && exposureIds.size > 0 && !exposureIds.has(levelDef.default_exposure)) {
          errors.push({
            severity: "error",
            code: "invalid_discipline_ref",
            filePath: discFilePath,
            message: `Level ${level} default_exposure "${levelDef.default_exposure}" is not declared in exposures`
          });
        }
      }
      const capFilePath = findYamlPath2(discDir, "capabilities");
      let capabilities = null;
      if (capFilePath) {
        scanContextLeakage(capFilePath, errors);
        try {
          const raw = yaml5.load(readFileSync8(capFilePath, "utf8"));
          const parsed = CapabilitiesConfigSchema.safeParse(raw);
          if (!parsed.success) {
            errors.push({
              severity: "error",
              code: "invalid_capabilities",
              filePath: capFilePath,
              message: `Invalid capabilities config: ${formatZodIssues3(parsed.error.issues)}`
            });
          } else {
            if (parsed.data.discipline !== discConfig.id) {
              errors.push({
                severity: "error",
                code: "capabilities_discipline_mismatch",
                filePath: capFilePath,
                message: `Capabilities discipline "${parsed.data.discipline}" does not match "${discConfig.id}"`
              });
            }
            capabilities = parsed.data;
          }
        } catch (err) {
          errors.push({
            severity: "error",
            code: "invalid_capabilities",
            filePath: capFilePath,
            message: err instanceof Error ? err.message : String(err)
          });
        }
      }
      const presetFiles = collectFiles2(
        join6(discDir, "presets"),
        (name) => name.endsWith(".yaml") || name.endsWith(".yml")
      );
      const discPresets = [];
      for (const presetPath of presetFiles) {
        scanContextLeakage(presetPath, errors);
        try {
          const raw = yaml5.load(readFileSync8(presetPath, "utf8"));
          const parsed = PresetConfigSchema.safeParse(raw);
          if (!parsed.success) {
            errors.push({
              severity: "error",
              code: "invalid_preset",
              filePath: presetPath,
              message: `Invalid preset schema: ${formatZodIssues3(parsed.error.issues)}`
            });
            continue;
          }
          if (parsed.data.discipline !== discConfig.id) {
            errors.push({
              severity: "error",
              code: "preset_discipline_mismatch",
              filePath: presetPath,
              message: `Preset "${parsed.data.id}" declares discipline "${parsed.data.discipline}" inside "${discConfig.id}"`
            });
          }
          const existingPreset = presetMap.get(parsed.data.id);
          if (existingPreset) {
            errors.push({
              severity: "error",
              code: "duplicate_preset_id",
              filePath: presetPath,
              message: `Duplicate preset ID "${parsed.data.id}" (also defined in ${existingPreset.filePath})`
            });
            continue;
          }
          const loadedPreset = { filePath: presetPath, config: parsed.data };
          presetMap.set(parsed.data.id, loadedPreset);
          discPresets.push(loadedPreset);
        } catch (err) {
          errors.push({
            severity: "error",
            code: "invalid_preset",
            filePath: presetPath,
            message: err instanceof Error ? err.message : String(err)
          });
        }
      }
      const loadedDisc = {
        dir: discDir,
        filePath: discFilePath,
        config: discConfig,
        capabilitiesFilePath: capFilePath,
        capabilities,
        presets: discPresets,
        specTemplatesDir: join6(discDir, "templates", "spec")
      };
      disciplineMap.set(discConfig.id, loadedDisc);
    }
  }
  const disciplines = Array.from(disciplineMap.values());
  const modules = Array.from(moduleMap.values());
  const presets = Array.from(presetMap.values());
  const representedDomains = new Set(modules.map((m) => m.frontmatter.domain));
  for (const domain of representedDomains) {
    const coreId = domain === "bridge" ? BRIDGE_CORE_ID : `${domain}/_core`;
    if (!moduleMap.has(coreId)) {
      errors.push({
        severity: "error",
        code: "missing_core",
        filePath: join6(resolvedRoot, "modules"),
        message: `Missing required core module "${coreId}" for domain "${domain}"`
      });
    }
  }
  const knownRefs = /* @__PURE__ */ new Set();
  for (const mod of modules) {
    knownRefs.add(mod.frontmatter.id);
    for (const cap of mod.frontmatter.provides) {
      knownRefs.add(cap);
    }
  }
  for (const mod of modules) {
    for (const req of mod.frontmatter.requires) {
      if (!knownRefs.has(req)) {
        errors.push({
          severity: "error",
          code: "broken_reference",
          filePath: mod.filePath,
          message: `Module "${mod.frontmatter.id}" requires unknown module or capability "${req}"`
        });
      }
    }
    for (const conflict of mod.frontmatter.conflicts) {
      if (!knownRefs.has(conflict)) {
        errors.push({
          severity: "error",
          code: "broken_reference",
          filePath: mod.filePath,
          message: `Module "${mod.frontmatter.id}" conflicts with unknown module or capability "${conflict}"`
        });
      }
    }
    for (const inc of mod.frontmatter.auto_include) {
      if (!moduleMap.has(inc)) {
        errors.push({
          severity: "error",
          code: "broken_reference",
          filePath: mod.filePath,
          message: `Module "${mod.frontmatter.id}" auto_includes unknown module ID "${inc}"`
        });
      }
    }
    if (mod.frontmatter.discipline_delta !== void 0 || mod.frontmatter.group === "discipline") {
      const deltaDisc = mod.frontmatter.discipline_delta;
      if (!deltaDisc) {
        errors.push({
          severity: "error",
          code: "invalid_stacked_delta",
          filePath: mod.filePath,
          message: `Discipline delta module "${mod.frontmatter.id}" must declare discipline_delta in frontmatter`
        });
      } else {
        if (mod.frontmatter.domain === "bridge" || !isStackedDomain(mod.frontmatter.domain)) {
          errors.push({
            severity: "error",
            code: "invalid_stacked_delta",
            filePath: mod.filePath,
            message: `Module "${mod.frontmatter.id}" declares discipline_delta on non-stacked domain "${mod.frontmatter.domain}"`
          });
        }
        if (mod.frontmatter.disciplines.includes("shared") || !mod.frontmatter.disciplines.includes(deltaDisc)) {
          errors.push({
            severity: "error",
            code: "invalid_stacked_delta",
            filePath: mod.filePath,
            message: `Stacked delta module "${mod.frontmatter.id}" must target disciplines: [${deltaDisc}] (not shared)`
          });
        }
        const coreMod = moduleMap.get(`${mod.frontmatter.domain}/_core`);
        if (coreMod) {
          const coreChecklist = new Set(
            coreMod.fragments.flatMap((f) => f.checklist.map((item) => item.text))
          );
          for (const frag of mod.fragments) {
            for (const item of frag.checklist) {
              if (coreChecklist.has(item.text)) {
                warnings.push({
                  severity: "warning",
                  code: "redundant_delta_checklist",
                  filePath: mod.filePath,
                  message: `Stacked delta "${mod.frontmatter.id}" repeats _core checklist item: "${item.text}"`
                });
              }
            }
          }
        }
      }
    }
  }
  detectGlobalAutoIncludeCycles(moduleMap, errors);
  for (const disc of disciplines) {
    if (disc.capabilities && disc.capabilitiesFilePath) {
      for (const bundle of disc.capabilities.capabilities) {
        for (const modId of [...bundle.unlock_modules, ...bundle.auto_select_modules]) {
          if (!moduleMap.has(modId)) {
            errors.push({
              severity: "error",
              code: "broken_capability_ref",
              filePath: disc.capabilitiesFilePath,
              message: `Cherry-pick capability "${bundle.id}" references unknown module "${modId}"`
            });
          }
        }
      }
    }
    validateSpecTemplateParity(disc, errors, warnings);
  }
  const catalogView = {
    rootDir: resolvedRoot,
    version: "0.0.0",
    disciplines,
    modules,
    presets,
    getDiscipline: (id) => disciplineMap.get(id),
    getCapabilities: (discId) => disciplineMap.get(discId)?.capabilities ?? void 0,
    getCapabilityBundle: (discId, cpId) => disciplineMap.get(discId)?.capabilities?.capabilities.find((b) => b.id === cpId),
    getCapabilitiesForLevel: (discId, baseLevel) => disciplineMap.get(discId)?.capabilities?.capabilities.filter((b) => b.allowed_base_levels.includes(baseLevel)) ?? [],
    getModule: (id) => moduleMap.get(id),
    getModulesByDomain: (domain) => modules.filter((m) => m.frontmatter.domain === domain),
    getGroupsForDomain: (domain) => Array.from(
      new Set(modules.filter((m) => m.frontmatter.domain === domain).map((m) => m.frontmatter.group))
    ),
    getPreset: (id) => presetMap.get(id),
    getPresetsByDiscipline: (discId) => [...disciplineMap.get(discId)?.presets ?? []],
    getDisciplineDeltaModule: (domain, discId) => modules.find(
      (m) => m.frontmatter.domain === domain && (m.frontmatter.discipline_delta === discId || m.frontmatter.id === `${domain}/discipline/${discId}`)
    ),
    getModulesForProfile: () => modules,
    getVisibleModules: () => modules
  };
  for (const preset of presets) {
    const resolved = resolveSelection(catalogView, {
      disciplines: {
        [preset.config.discipline]: {
          level: preset.config.level,
          ...preset.config.mode ? { mode: preset.config.mode } : {},
          ...preset.config.exposure ? { exposure: preset.config.exposure } : {},
          cherry_picks: preset.config.cherry_picks
        }
      },
      activeDomains: preset.config.domains,
      selectedModuleIds: preset.config.modules
    });
    if (!resolved.ok) {
      for (const err of resolved.errors) {
        errors.push({
          severity: "error",
          code: "preset_resolution",
          filePath: preset.filePath,
          message: `Preset "${preset.config.id}": ${err.message}`
        });
      }
    }
  }
  return {
    ok: errors.length === 0,
    rootDir: resolvedRoot,
    disciplineCount: disciplines.length,
    moduleCount: modules.length,
    presetCount: presets.length,
    errors,
    warnings
  };
}

// cli/src/commands/validate.ts
function runValidate(options = {}) {
  const io = options.io ?? defaultIO;
  let lang;
  try {
    lang = parseLang(options.lang, DEFAULT_LANG);
  } catch (err) {
    io.stderr(error(err instanceof Error ? err.message : String(err)));
    return 1;
  }
  const messages = getMessages(lang);
  const catalogDir = options.catalogDir ?? process.env.SPECFORGE_CATALOG ?? resolvePackageRoot();
  const report = validateCatalog(catalogDir);
  if (options.json) {
    io.stdout(JSON.stringify(report, null, 2));
    return report.ok ? 0 : 1;
  }
  const lines = [
    heading(`${messages.cli.banner} validate`),
    `  Root: ${report.rootDir}`,
    `  Disciplines: ${report.disciplineCount} | Modules: ${report.moduleCount} | Presets: ${report.presetCount}`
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

// cli/src/index.ts
function collectValues(value, previous) {
  return [...previous, value];
}
function createProgram(io = defaultIO) {
  const messages = getMessages(DEFAULT_LANG);
  const program = new Command();
  program.name("specforge").description(messages.cli.description).version(readPackageVersion()).option("--lang <lang>", messages.cli.langOption);
  program.command("start").description(messages.commands.start.description).option("--force", "Overwrite existing .playbook/DISCOVERY_GUIDE.md").option("--catalog <dir>", "Override catalog root directory").action((opts, cmd) => {
    const globals = cmd.optsWithGlobals();
    const code = runStart({
      lang: globals.lang,
      force: opts.force,
      catalogDir: opts.catalog,
      io
    });
    process.exitCode = code;
  });
  program.command("kickoff").description(messages.commands.kickoff.description).option("--profile <path>", "Path to profile YAML (default: .playbook/profile.yaml)").option("--discipline <id>", "Override primary discipline ID").option("--level <level>", "Override Base Level (L1 | L2 | L3 | L4)").option("--mode <mode>", "Override architecture mode").option("--exposure <exposure>", "Override user exposure profile (L3+)").option(
    "--cherry-pick <id>",
    "Enable cherry-pick capability (repeatable or comma-separated)",
    collectValues,
    []
  ).option("-p, --preset <id>", "Pre-fill kickoff from a preset ID").option("-d, --domains <csv>", "Comma-separated active domains").option("--guide-out <dir>", "Default guide output folder written into forms").option("--spec-dir <dir>", "Target directory for SPEC templates").option("--checklist-only", "Only write .playbook/SPEC_CHECKLIST.md").option("--no-spec-templates", "Skip scaffolding docs/spec/ templates").option("--force", "Overwrite existing kickoff files").option("--catalog <dir>", "Override catalog root directory").action((opts, cmd) => {
    const globals = cmd.optsWithGlobals();
    const code = runKickoff({
      profile: opts.profile,
      discipline: opts.discipline,
      level: opts.level,
      mode: opts.mode,
      exposure: opts.exposure,
      cherryPick: opts.cherryPick,
      preset: opts.preset,
      domains: opts.domains,
      guideOut: opts.guideOut,
      specDir: opts.specDir,
      lang: globals.lang,
      checklistOnly: opts.checklistOnly,
      noSpecTemplates: opts.specTemplates === false,
      force: opts.force,
      catalogDir: opts.catalog,
      io
    });
    process.exitCode = code;
  });
  program.command("form").description(messages.commands.form.description).option("-f, --format <format>", "Form format: md, yaml, or web", "md").option("--profile <path>", "Filter form using a profile YAML").option("--discipline <id>", "Filter form by discipline ID").option("--level <level>", "Filter form by Base Level (L1 | L2 | L3 | L4)").option(
    "--cherry-pick <id>",
    "Include cherry-pick capability (repeatable or comma-separated)",
    collectValues,
    []
  ).option("-p, --preset <id>", "Pre-fill form checkboxes from a preset").option("-o, --out <path>", "Output file path").option("--guide-out <dir>", "Default guide output folder written into the form").option("--spec-dir <dir>", "Default SPEC folder written into the form").option("--force", "Overwrite existing form file").option("--catalog <dir>", "Override catalog root directory").action((opts, cmd) => {
    const globals = cmd.optsWithGlobals();
    const code = runForm({
      format: opts.format,
      profile: opts.profile,
      discipline: opts.discipline,
      level: opts.level,
      cherryPick: opts.cherryPick,
      preset: opts.preset,
      out: opts.out,
      guideOut: opts.guideOut,
      specDir: opts.specDir,
      lang: globals.lang,
      force: opts.force,
      catalogDir: opts.catalog,
      io
    });
    process.exitCode = code;
  });
  program.command("init").description(messages.commands.init.description).option("-c, --config <path>", "Initialize from PLAYBOOK_FORM.md or playbook.form.yaml").option("--profile <path>", "Load project profile from YAML (default: .playbook/profile.yaml)").option("-p, --preset <id>", "Use a predefined preset").option("--discipline <id>", "Primary discipline ID").option("--level <level>", "Base Level (L1 | L2 | L3 | L4)").option("--mode <mode>", "Architecture mode").option("--exposure <exposure>", "Exposure profile (L3+)").option(
    "--cherry-pick <id>",
    "Enable cherry-pick capability (repeatable or comma-separated)",
    collectValues,
    []
  ).option("-d, --domains <csv>", "Comma-separated active domains").option("-m, --modules <csv>", "Comma-separated module IDs to select").option("-o, --out <dir>", "Output directory for compiled guides").option("--spec-dir <dir>", "Directory of project SPEC documents").option("-y, --yes", "Run non-interactively without prompts").option("--dry-run", "Validate and preview output without writing files").option("--force-agents", "Overwrite existing AGENTS.md").option("--catalog <dir>", "Override catalog root directory").action(async (opts, cmd) => {
    const globals = cmd.optsWithGlobals();
    const code = await runInit({
      config: opts.config,
      profile: opts.profile,
      preset: opts.preset,
      discipline: opts.discipline,
      level: opts.level,
      mode: opts.mode,
      exposure: opts.exposure,
      cherryPick: opts.cherryPick,
      domains: opts.domains,
      modules: opts.modules,
      out: opts.out,
      specDir: opts.specDir,
      lang: globals.lang,
      yes: opts.yes,
      dryRun: opts.dryRun,
      forceAgents: opts.forceAgents,
      catalogDir: opts.catalog,
      io
    });
    process.exitCode = code;
  });
  program.command("update").description(messages.commands.update.description).option("--catalog <dir>", "Override catalog root directory").action((opts, cmd) => {
    const globals = cmd.optsWithGlobals();
    const code = runUpdate({
      lang: globals.lang,
      catalogDir: opts.catalog,
      io
    });
    process.exitCode = code;
  });
  program.command("reconfigure").description(messages.commands.reconfigure.description).option("--add <csv>", "Comma-separated module IDs to add").option("--remove <csv>", "Comma-separated module IDs to remove").option("-d, --domains <csv>", "Comma-separated active domains").option("--discipline <id>", "Target discipline ID to update").option("--level <level>", "Change or upgrade Base Level (L1 | L2 | L3 | L4)").option("--mode <mode>", "Update architecture mode").option("--exposure <exposure>", "Update exposure profile (L3+)").option(
    "--cherry-pick <id>",
    "Toggle cherry-pick capability (repeatable or comma-separated; prefix '-' to remove)",
    collectValues,
    []
  ).option(
    "--remove-cherry-pick <id>",
    "Remove cherry-pick capability (repeatable or comma-separated)",
    collectValues,
    []
  ).option("-o, --out <dir>", "Update guide output directory").option("--spec-dir <dir>", "Update SPEC directory").option("-y, --yes", "Run non-interactively without prompts").option("--force-agents", "Regenerate AGENTS.md instead of preserving existing file").option("--catalog <dir>", "Override catalog root directory").action(async (opts, cmd) => {
    const globals = cmd.optsWithGlobals();
    const code = await runReconfigure({
      add: opts.add,
      remove: opts.remove,
      domains: opts.domains,
      discipline: opts.discipline,
      level: opts.level,
      mode: opts.mode,
      exposure: opts.exposure,
      cherryPick: opts.cherryPick,
      removeCherryPick: opts.removeCherryPick,
      out: opts.out,
      specDir: opts.specDir,
      lang: globals.lang,
      yes: opts.yes,
      forceAgents: opts.forceAgents,
      catalogDir: opts.catalog,
      io
    });
    process.exitCode = code;
  });
  program.command("list").description(messages.commands.list.description).option("--discipline <id>", "Filter by discipline ID").option("--level <level>", "Filter by Base Level (L1 | L2 | L3 | L4)").option("-d, --domain <domain>", "Filter modules by domain or bridge").option("--presets", "List presets only").option("--json", "Output machine-readable JSON").option("--catalog <dir>", "Override catalog root directory").action((opts, cmd) => {
    const globals = cmd.optsWithGlobals();
    const code = runList({
      discipline: opts.discipline,
      level: opts.level,
      domain: opts.domain,
      presets: opts.presets,
      lang: globals.lang,
      json: opts.json,
      catalogDir: opts.catalog,
      io
    });
    process.exitCode = code;
  });
  program.command("validate").description(messages.commands.validate.description).option("--json", "Output machine-readable JSON").option("--catalog <dir>", "Override catalog root directory").action((opts, cmd) => {
    const globals = cmd.optsWithGlobals();
    const code = runValidate({
      lang: globals.lang,
      json: opts.json,
      catalogDir: opts.catalog,
      io
    });
    process.exitCode = code;
  });
  return program;
}
async function runCli(argv = process.argv, io = defaultIO) {
  const program = createProgram(io);
  await program.parseAsync(argv);
}
function isDirectEntry() {
  if (!process.argv[1]) {
    return false;
  }
  try {
    return realpathSync(fileURLToPath2(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}
if (isDirectEntry()) {
  runCli().catch((err) => {
    defaultIO.stderr(error(err instanceof Error ? err.message : String(err)));
    process.exitCode = 1;
  });
}
export {
  createProgram,
  runCli
};
