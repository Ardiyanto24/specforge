import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import yaml from "js-yaml";
import { describe, expect, it } from "vitest";
import {
  CapabilitiesConfigSchema,
  DisciplineConfigSchema,
  ModuleFrontmatterSchema,
  PlaybookManifestSchema,
  PresetConfigSchema,
  ProfileConfigSchema,
  compareLevels,
  getGuideFilename,
  getSpecFilename,
  isLevelAtLeast,
  isLevelInRange,
  isSpecDomain,
  isStackedDomain,
  levelToNumber,
  maxLevel,
} from "../src/core/schema.js";
import {
  DOMAIN_META,
  DOMAIN_SECTION_ORDER,
  formatRequirementLabel,
  getDomainLabel,
  getGroupMeta,
  getPairedSpecFile,
  isMultiSelectGroup,
  sortGroupNames,
} from "../src/core/groups.js";
import { parseLang } from "../src/core/i18n.js";

describe("level helpers", () => {
  it("compares and checks level bounds accurately", () => {
    expect(levelToNumber("L1")).toBe(1);
    expect(levelToNumber("L4")).toBe(4);
    expect(compareLevels("L1", "L3")).toBeLessThan(0);
    expect(compareLevels("L3", "L3")).toBe(0);
    expect(compareLevels("L4", "L2")).toBeGreaterThan(0);
    expect(isLevelAtLeast("L3", "L2")).toBe(true);
    expect(isLevelAtLeast("L1", "L2")).toBe(false);
    expect(isLevelInRange("L2", "L1", "L3")).toBe(true);
    expect(isLevelInRange("L4", "L1", "L3")).toBe(false);
    expect(maxLevel("L2", "L4")).toBe("L4");
  });
});

describe("domain metadata helpers", () => {
  it("maps spec and stacked domains accurately", () => {
    expect(isSpecDomain("frontend")).toBe(true);
    expect(isSpecDomain("ops")).toBe(true);
    expect(isSpecDomain("git")).toBe(false);
    expect(isStackedDomain("git")).toBe(true);
    expect(isStackedDomain("security")).toBe(true);
    expect(isStackedDomain("frontend")).toBe(false);
    expect(getGuideFilename("git")).toBe("GIT_GUIDE.md");
    expect(getSpecFilename("ops")).toBe("OPS_SPEC.md");
    expect(getPairedSpecFile("git")).toBeNull();
    expect(getPairedSpecFile("database")).toBe("DATABASE_SPEC.md");
  });

  it("provides bilingual domain, group, and capability metadata", () => {
    expect(DOMAIN_SECTION_ORDER).toHaveLength(8);
    expect(Object.keys(DOMAIN_META)).toHaveLength(8);
    expect(getDomainLabel("security", "en").label).toBe("Security");
    expect(getDomainLabel("security", "id").label).toContain("Keamanan");
    expect(isMultiSelectGroup("frontend", "framework")).toBe(false);
    expect(isMultiSelectGroup("frontend", "addons")).toBe(true);
    expect(getGroupMeta("frontend", "custom-group", "en").order).toBe(999);
    expect(sortGroupNames("frontend", ["addons", "framework", "rendering"])).toEqual([
      "framework",
      "rendering",
      "addons",
    ]);
    expect(formatRequirementLabel("lang:go", "en")).toBe("Go backend runtime");
    expect(formatRequirementLabel("lang:go", "id")).toBe("Runtime backend Go");
    expect(formatRequirementLabel("unknown:tag", "en")).toBe("`unknown:tag`");
  });

  it("validates supported CLI languages", () => {
    expect(parseLang(undefined)).toBe("en");
    expect(parseLang("ID")).toBe("id");
    expect(() => parseLang("fr")).toThrow(/Unsupported language/);
  });
});

describe("ModuleFrontmatterSchema", () => {
  const validModule = {
    id: "frontend/framework/nextjs",
    domain: "frontend",
    group: "framework",
    title: "Next.js",
    description: "React full-stack framework",
    order: 10,
    disciplines: ["web"],
    min_level: "L1",
    max_level: "L4",
    provides: ["fe:nextjs", "fe:ssr-capable"],
  };

  it("accepts valid module frontmatter and applies defaults", () => {
    const parsed = ModuleFrontmatterSchema.parse(validModule);
    expect(parsed.requires).toEqual([]);
    expect(parsed.conflicts).toEqual([]);
    expect(parsed.auto_include).toEqual([]);
    expect(parsed.min_level).toBe("L1");
    expect(parsed.max_level).toBe("L4");
  });

  it("rejects min_level greater than max_level", () => {
    const result = ModuleFrontmatterSchema.safeParse({
      ...validModule,
      min_level: "L4",
      max_level: "L2",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain("min_level");
    }
  });

  it("rejects unknown domains and invalid module IDs", () => {
    expect(
      ModuleFrontmatterSchema.safeParse({ ...validModule, domain: "mobile" }).success,
    ).toBe(false);
    expect(
      ModuleFrontmatterSchema.safeParse({ ...validModule, id: "Frontend/NextJS!" }).success,
    ).toBe(false);
  });

  it("rejects duplicate discipline entries", () => {
    expect(
      ModuleFrontmatterSchema.safeParse({ ...validModule, disciplines: ["web", "web"] }).success,
    ).toBe(false);
  });
});

describe("DisciplineConfigSchema & CapabilitiesConfigSchema", () => {
  const levelDef = {
    title: { en: "Static", id: "Statis" },
    summary: { en: "Informational web", id: "Web informasional" },
    included: { en: ["Static pages"], id: ["Halaman statis"] },
    hard_boundaries: { en: ["No backend DB"], id: ["Tanpa DB backend"] },
    active_domains: ["frontend", "git"],
    spec_files: ["PROJECT_BRIEF.md"],
  };

  it("validates discipline.yaml structure", () => {
    const parsed = DisciplineConfigSchema.parse({
      id: "web",
      name: { en: "Web Development", id: "Pengembangan Web" },
      description: { en: "Full web stack", id: "Stack web lengkap" },
      modes: [
        {
          id: "static",
          label: { en: "Static", id: "Statis" },
          description: { en: "Static output", id: "Output statis" },
          min_level: "L1",
          max_level: "L1",
        },
      ],
      levels: {
        L1: levelDef,
        L2: levelDef,
        L3: levelDef,
        L4: { ...levelDef, requires_adr_dir: true },
      },
    });
    expect(parsed.levels.L4.requires_adr_dir).toBe(true);
    expect(parsed.levels.L1.requires_adr_dir).toBe(false);
  });

  it("validates capabilities.yaml and rejects invalid base level bounds", () => {
    const valid = CapabilitiesConfigSchema.parse({
      discipline: "web",
      capabilities: [
        {
          id: "payment-webhook-integrity",
          title: { en: "Payment Webhook Integrity", id: "Integritas Webhook Pembayaran" },
          description: { en: "Signed idempotent webhooks", id: "Webhook bertanda tangan idempoten" },
          why_it_matters: { en: "Prevents double charges", id: "Mencegah tagihan ganda" },
          from_level: "L3",
          allowed_base_levels: ["L2"],
          unlock_modules: ["backend/addons/payment-webhooks"],
        },
      ],
    });
    expect(valid.guardrail.warning_threshold).toBe(3);

    const invalid = CapabilitiesConfigSchema.safeParse({
      discipline: "web",
      capabilities: [
        {
          id: "bad-cap",
          title: { en: "Bad", id: "Salah" },
          description: { en: "Invalid", id: "Tidak valid" },
          why_it_matters: { en: "None", id: "Tidak ada" },
          from_level: "L2",
          allowed_base_levels: ["L3"],
        },
      ],
    });
    expect(invalid.success).toBe(false);
  });
});

describe("ProfileConfigSchema, PresetConfigSchema, and PlaybookManifestSchema", () => {
  it("validates .playbook/profile.yaml schema v1", () => {
    const profile = ProfileConfigSchema.parse({
      schema_version: 1,
      project_name: "TokoKu Commerce",
      summary: "Public B2C e-commerce",
      disciplines: {
        web: {
          level: "L3",
          mode: "fullstack",
          exposure: "public-standard",
          cherry_picks: [],
        },
      },
    });
    expect(profile.lang).toBe("en");
    expect(profile.out_dir).toBe("docs/guide");
    expect(profile.spec_dir).toBe("docs/spec");
  });

  it("rejects empty disciplines in profile and manifest", () => {
    expect(
      ProfileConfigSchema.safeParse({
        schema_version: 1,
        project_name: "Empty",
        disciplines: {},
      }).success,
    ).toBe(false);

    expect(
      PlaybookManifestSchema.safeParse({
        schemaVersion: 1,
        catalogVersion: "1.0.0",
        disciplines: {},
        domains: ["frontend"],
        selected: [],
        resolved: ["frontend/_core"],
      }).success,
    ).toBe(false);
  });

  it("validates preset and manifest schemas", () => {
    const preset = PresetConfigSchema.parse({
      id: "web-l1-astro-static",
      discipline: "web",
      level: "L1",
      mode: "static",
      title: { en: "Astro Static", id: "Astro Statis" },
      description: { en: "Fast static site", id: "Situs statis cepat" },
      domains: ["frontend", "git"],
      modules: ["frontend/framework/astro", "frontend/rendering/ssg"],
    });
    expect(preset.cherry_picks).toEqual([]);

    const manifest = PlaybookManifestSchema.parse({
      schemaVersion: 1,
      catalogVersion: "1.0.0",
      lang: "id",
      disciplines: {
        web: { level: "L1", mode: "static", cherry_picks: [] },
      },
      domains: ["frontend", "git"],
      preset: "web-l1-astro-static",
      selected: ["frontend/framework/astro"],
      resolved: ["frontend/_core", "frontend/framework/astro", "git/_core"],
    });
    expect(manifest.outDir).toBe("docs/guide");
    expect(manifest.specDir).toBe("docs/spec");
  });
});

describe("web discipline registry & bilingual SPEC templates", () => {
  const repoRoot = resolve(import.meta.dirname, "../..");
  const webDir = join(repoRoot, "disciplines", "web");

  it("parses disciplines/web/discipline.yaml with binding L1-L4 definitions", () => {
    const raw = yaml.load(readFileSync(join(webDir, "discipline.yaml"), "utf8"));
    const parsed = DisciplineConfigSchema.parse(raw);

    expect(parsed.id).toBe("web");
    expect(parsed.modes.map((m) => m.id)).toEqual(["static", "client-only", "baas", "fullstack"]);
    expect(parsed.exposures.map((e) => e.id)).toEqual([
      "controlled-internal",
      "public-standard",
      "high-risk-regulated",
    ]);
    expect(parsed.levels.L1.spec_files).toEqual(["PROJECT_BRIEF.md"]);
    expect(parsed.levels.L2.spec_files).toEqual(["PROJECT_SPEC.md"]);
    expect(parsed.levels.L3.spec_files).toHaveLength(8);
    expect(parsed.levels.L4.spec_files).toHaveLength(8);
    expect(parsed.levels.L4.requires_adr_dir).toBe(true);
  });

  it("parses disciplines/web/capabilities.yaml with all 9 official cherry-picks", () => {
    const raw = yaml.load(readFileSync(join(webDir, "capabilities.yaml"), "utf8"));
    const parsed = CapabilitiesConfigSchema.parse(raw);

    expect(parsed.discipline).toBe("web");
    expect(parsed.guardrail.warning_threshold).toBe(3);
    expect(parsed.capabilities).toHaveLength(9);
    expect(parsed.capabilities.map((c) => c.id)).toEqual([
      "baas-form-persistence",
      "payment-webhook-integrity",
      "security-hardening-pack",
      "observability-pack",
      "background-jobs-queue",
      "multi-tenant-isolation",
      "audit-compliance-pack",
      "high-availability-db",
      "multi-app-monorepo",
    ]);
  });

  it("maintains full EN/ID parity across all 20 SPEC templates with localized tags", () => {
    const enDir = join(webDir, "templates", "spec", "en");
    const idDir = join(webDir, "templates", "spec", "id");
    const expected = [
      "BACKEND_SPEC.md.tmpl",
      "DATABASE_SPEC.md.tmpl",
      "FEATURE_SPEC.md.tmpl",
      "FRONTEND_SPEC.md.tmpl",
      "OBSERVABILITY_SPEC.md.tmpl",
      "OPS_SPEC.md.tmpl",
      "PROJECT_BRIEF.md.tmpl",
      "PROJECT_SPEC.md.tmpl",
      "PROJECT_SPEC_L2.md.tmpl",
      "SECURITY_SPEC.md.tmpl",
    ];

    const enFiles = readdirSync(enDir).sort();
    const idFiles = readdirSync(idDir).sort();
    expect(enFiles).toEqual(expected);
    expect(idFiles).toEqual(expected);

    for (const file of expected) {
      const enContent = readFileSync(join(enDir, file), "utf8");
      const idContent = readFileSync(join(idDir, file), "utf8");
      expect(enContent).toContain("[Decision]");
      expect(enContent).toContain("[Open]");
      expect(enContent).toContain("{{OUT_DIR}}");
      expect(enContent).not.toContain("—");
      expect(idContent).toContain("[Putusan]");
      expect(idContent).toContain("[Terbuka]");
      expect(idContent).toContain("{{OUT_DIR}}");
      expect(idContent).not.toContain("—");
    }
  });
});
