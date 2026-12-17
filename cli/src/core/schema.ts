import { z } from "zod";
import { LANGS } from "./i18n.js";
import { isSafeRelativeDir } from "./paths.js";

export const LEVELS = ["L1", "L2", "L3", "L4"] as const;
export const LevelSchema = z.enum(LEVELS);
export type Level = z.infer<typeof LevelSchema>;

const LEVEL_RANK: Readonly<Record<Level, number>> = {
  L1: 1,
  L2: 2,
  L3: 3,
  L4: 4,
};

export function levelToNumber(level: Level): number {
  return LEVEL_RANK[level];
}

export function compareLevels(a: Level, b: Level): number {
  return LEVEL_RANK[a] - LEVEL_RANK[b];
}

export function isLevelAtLeast(actual: Level, required: Level): boolean {
  return LEVEL_RANK[actual] >= LEVEL_RANK[required];
}

export function isLevelInRange(level: Level, minLevel: Level, maxLevel: Level = "L4"): boolean {
  const rank = LEVEL_RANK[level];
  return rank >= LEVEL_RANK[minLevel] && rank <= LEVEL_RANK[maxLevel];
}

export function maxLevel(a: Level, b: Level): Level {
  return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
}

export const LangSchema = z.enum(LANGS);
export type Lang = z.infer<typeof LangSchema>;

export const LocalizedTextSchema = z
  .object({
    en: z.string().min(1),
    id: z.string().min(1),
  })
  .strict();

export const LocalizedStringListSchema = z
  .object({
    en: z.array(z.string().min(1)).min(1),
    id: z.array(z.string().min(1)).min(1),
  })
  .strict();

export const DOMAINS = [
  "frontend",
  "backend",
  "database",
  "security",
  "observability",
  "git",
  "ops",
] as const;
export const DomainSchema = z.enum(DOMAINS);
export type Domain = z.infer<typeof DomainSchema>;

export const SPEC_DOMAINS = [
  "frontend",
  "backend",
  "database",
  "security",
  "observability",
  "ops",
] as const;
export const SpecDomainSchema = z.enum(SPEC_DOMAINS);
export type SpecDomain = z.infer<typeof SpecDomainSchema>;

export const STACKED_DOMAINS = ["security", "observability", "git", "ops"] as const;
export const StackedDomainSchema = z.enum(STACKED_DOMAINS);
export type StackedDomain = z.infer<typeof StackedDomainSchema>;

export const MODULE_DOMAINS = [...DOMAINS, "bridge"] as const;
export const ModuleDomainSchema = z.enum(MODULE_DOMAINS);
export type ModuleDomain = z.infer<typeof ModuleDomainSchema>;

export const PROJECT_BRIEF_FILENAME = "PROJECT_BRIEF.md";
export const PROJECT_SPEC_FILENAME = "PROJECT_SPEC.md";
export const FEATURE_SPEC_FILENAME = "FEATURE_SPEC.md";

export const DOMAIN_GUIDE_FILES: Readonly<Record<Domain, string>> = {
  frontend: "FRONTEND_GUIDE.md",
  backend: "BACKEND_GUIDE.md",
  database: "DATABASE_GUIDE.md",
  security: "SECURITY_GUIDE.md",
  observability: "OBSERVABILITY_GUIDE.md",
  git: "GIT_GUIDE.md",
  ops: "OPS_GUIDE.md",
};

export const DOMAIN_SPEC_FILES: Readonly<Record<SpecDomain, string>> = {
  frontend: "FRONTEND_SPEC.md",
  backend: "BACKEND_SPEC.md",
  database: "DATABASE_SPEC.md",
  security: "SECURITY_SPEC.md",
  observability: "OBSERVABILITY_SPEC.md",
  ops: "OPS_SPEC.md",
};

const SPEC_DOMAIN_SET = new Set<string>(SPEC_DOMAINS);
const STACKED_DOMAIN_SET = new Set<string>(STACKED_DOMAINS);

export function isSpecDomain(domain: Domain): domain is SpecDomain {
  return SPEC_DOMAIN_SET.has(domain);
}

export function isStackedDomain(domain: Domain): domain is StackedDomain {
  return STACKED_DOMAIN_SET.has(domain);
}

export function getGuideFilename(domain: Domain): string {
  return DOMAIN_GUIDE_FILES[domain];
}

export function getSpecFilename(domain: SpecDomain): string {
  return DOMAIN_SPEC_FILES[domain];
}

export const ModuleIdSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9][a-z0-9/_-]*$/, "Module ID must use lowercase letters, numbers, '/', '_', or '-'");

export const TagOrIdSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9][a-z0-9/:_-]*$/, "Reference must be a valid module ID or capability tag");

export const SlugSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Identifier must use lowercase letters, numbers, '_' or '-'");

export const SafeRelativeDirSchema = z
  .string()
  .min(1)
  .refine(isSafeRelativeDir, {
    message: 'Directory path must be relative inside the project root without ".." segments',
  });

export const SafeFilenameSchema = z
  .string()
  .min(1)
  .regex(/^[A-Za-z0-9._-]+$/, "Filename must not contain path separators")
  .refine((name) => name !== "." && name !== ".." && !name.includes(".."), {
    message: 'Filename must not contain ".."',
  });

const UniqueDomainsSchema = z
  .array(DomainSchema)
  .min(1)
  .refine((items) => new Set(items).size === items.length, {
    message: "Domains must not contain duplicates",
  });

const UniqueDisciplinesSchema = z
  .array(SlugSchema)
  .min(1)
  .refine((items) => new Set(items).size === items.length, {
    message: "Disciplines must not contain duplicates",
  });

export const ModuleFrontmatterSchema = z
  .object({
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
    auto_include: z.array(ModuleIdSchema).default([]),
  })
  .strict()
  .refine((data) => compareLevels(data.min_level, data.max_level) <= 0, {
    message: "min_level must be less than or equal to max_level",
    path: ["max_level"],
  });

export type ModuleFrontmatter = z.infer<typeof ModuleFrontmatterSchema>;

const DisciplineModeSchema = z
  .object({
    id: SlugSchema,
    label: LocalizedTextSchema,
    description: LocalizedTextSchema,
    min_level: LevelSchema.default("L1"),
    max_level: LevelSchema.default("L4"),
    domains: UniqueDomainsSchema.optional(),
  })
  .strict()
  .refine((data) => compareLevels(data.min_level, data.max_level) <= 0, {
    message: "Mode min_level must be less than or equal to max_level",
    path: ["max_level"],
  });

const DisciplineExposureSchema = z
  .object({
    id: SlugSchema,
    label: LocalizedTextSchema,
    description: LocalizedTextSchema,
    min_level: LevelSchema.default("L3"),
  })
  .strict();

const LevelDefinitionSchema = z
  .object({
    title: LocalizedTextSchema,
    summary: LocalizedTextSchema,
    included: LocalizedStringListSchema,
    hard_boundaries: LocalizedStringListSchema,
    active_domains: UniqueDomainsSchema,
    conditional_domains: z.array(DomainSchema).default([]),
    spec_files: z.array(SafeFilenameSchema).min(1),
    requires_adr_dir: z.boolean().default(false),
    default_mode: SlugSchema.optional(),
    default_exposure: SlugSchema.optional(),
  })
  .strict();

export const DisciplineConfigSchema = z
  .object({
    id: SlugSchema,
    name: LocalizedTextSchema,
    description: LocalizedTextSchema,
    modes: z.array(DisciplineModeSchema).default([]),
    exposures: z.array(DisciplineExposureSchema).default([]),
    levels: z
      .object({
        L1: LevelDefinitionSchema,
        L2: LevelDefinitionSchema,
        L3: LevelDefinitionSchema,
        L4: LevelDefinitionSchema,
      })
      .strict(),
  })
  .strict();

export type DisciplineConfig = z.infer<typeof DisciplineConfigSchema>;
export type LevelDefinition = z.infer<typeof LevelDefinitionSchema>;

export const CapabilityBundleSchema = z
  .object({
    id: SlugSchema,
    title: LocalizedTextSchema,
    description: LocalizedTextSchema,
    why_it_matters: LocalizedTextSchema,
    from_level: LevelSchema,
    allowed_base_levels: z.array(LevelSchema).min(1),
    unlock_domains: z.array(DomainSchema).default([]),
    unlock_spec_files: z.array(SafeFilenameSchema).default([]),
    unlock_modules: z.array(ModuleIdSchema).default([]),
    auto_select_modules: z.array(ModuleIdSchema).default([]),
  })
  .strict()
  .refine(
    (data) => data.allowed_base_levels.every((base) => compareLevels(base, data.from_level) < 0),
    {
      message: "Every allowed_base_level must be strictly lower than from_level",
      path: ["allowed_base_levels"],
    },
  );

export type CapabilityBundle = z.infer<typeof CapabilityBundleSchema>;

export const CapabilitiesConfigSchema = z
  .object({
    discipline: SlugSchema,
    guardrail: z
      .object({
        warning_threshold: z.number().int().min(1).default(3),
      })
      .strict()
      .default({ warning_threshold: 3 }),
    capabilities: z
      .array(CapabilityBundleSchema)
      .min(1)
      .refine((items) => new Set(items.map((item) => item.id)).size === items.length, {
        message: "Capability IDs must be unique",
      }),
  })
  .strict();

export type CapabilitiesConfig = z.infer<typeof CapabilitiesConfigSchema>;

export const DisciplineProfileEntrySchema = z
  .object({
    level: LevelSchema,
    mode: SlugSchema.optional(),
    exposure: SlugSchema.optional(),
    cherry_picks: z.array(SlugSchema).default([]),
  })
  .strict();

export type DisciplineProfileEntry = z.infer<typeof DisciplineProfileEntrySchema>;

const NonEmptyDisciplinesRecordSchema = z
  .record(SlugSchema, DisciplineProfileEntrySchema)
  .refine((record) => Object.keys(record).length > 0, {
    message: "At least one discipline entry is required",
  });

export const ProfileConfigSchema = z
  .object({
    schema_version: z.literal(1),
    lang: LangSchema.default("en"),
    project_name: z.string().min(1),
    summary: z.string().default(""),
    disciplines: NonEmptyDisciplinesRecordSchema,
    out_dir: SafeRelativeDirSchema.default("docs/guide"),
    spec_dir: SafeRelativeDirSchema.default("docs/spec"),
  })
  .strict();

export type ProfileConfig = z.infer<typeof ProfileConfigSchema>;

export const PresetConfigSchema = z
  .object({
    id: SlugSchema,
    discipline: SlugSchema,
    level: LevelSchema,
    mode: SlugSchema.optional(),
    exposure: SlugSchema.optional(),
    cherry_picks: z.array(SlugSchema).default([]),
    title: LocalizedTextSchema,
    description: LocalizedTextSchema,
    domains: UniqueDomainsSchema,
    modules: z.array(ModuleIdSchema).min(1),
  })
  .strict();

export type PresetConfig = z.infer<typeof PresetConfigSchema>;

export const PlaybookManifestSchema = z
  .object({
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
    generatedAt: z.string().min(1).optional(),
  })
  .strict();

export type PlaybookManifest = z.infer<typeof PlaybookManifestSchema>;
