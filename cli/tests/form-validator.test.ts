import { cpSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { loadCatalog } from "../src/core/catalog.js";
import {
  generateMarkdownForm,
  generateYamlForm,
  parseFormConfig,
  parseFormFile,
} from "../src/core/form.js";
import type { ProfileConfig } from "../src/core/schema.js";
import { validateCatalog } from "../src/core/validator.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURE_ROOT = resolve(__dirname, "fixtures", "catalog");
const catalog = loadCatalog(FIXTURE_ROOT);

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function cloneFixtureCatalog(): string {
  const dir = createTempDir("specforge-val-");
  cpSync(FIXTURE_ROOT, dir, { recursive: true });
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("filtered PLAYBOOK_FORM generation and round-trip parsing", () => {
  it("filters Markdown form to L1 profile, pre-checks auto-selected cherry-picks, and round-trips via parseFormFile", () => {
    const profile: ProfileConfig = {
      schema_version: 1,
      lang: "en",
      project_name: "Static Portfolio",
      summary: "Portfolio with lead capture",
      disciplines: {
        web: {
          level: "L1",
          mode: "static",
          cherry_picks: ["baas-form-persistence"],
        },
      },
      out_dir: "docs/guide",
      spec_dir: "docs/spec",
    };

    const md = generateMarkdownForm(catalog, { profile, lang: "en" });
    expect(md).not.toContain("\r\n");
    expect(md).toContain("- [x] `frontend`");
    expect(md).toContain("- [x] `git`");
    expect(md).toContain("- [x] `bridges/web/baas-form-persistence`");
    expect(md).not.toContain("frontend/rendering/ssr");
    expect(md).not.toContain("backend/framework/go-echo");

    // Simulate user checking frontend options
    const checkedMd = md
      .replace("- [ ] `frontend/framework/nextjs`", "- [x] `frontend/framework/nextjs`")
      .replace("- [ ] `frontend/rendering/ssg`", "- [x] `frontend/rendering/ssg`")
      .replace("- [ ] `git/branching/trunk-based`", "- [x] `git/branching/trunk-based`");

    const dir = createTempDir("specforge-form-");
    const formPath = join(dir, "PLAYBOOK_FORM.md");
    writeFileSync(formPath, checkedMd, "utf8");

    const parsed = parseFormFile(formPath);
    expect(parsed.format).toBe("md");
    expect(parsed.lang).toBe("en");
    expect(parsed.outDir).toBe("docs/guide");
    expect(parsed.specDir).toBe("docs/spec");
    expect(parsed.domains).toEqual(["frontend", "git"]);
    expect(parsed.disciplines).toEqual({
      web: {
        level: "L1",
        mode: "static",
        cherry_picks: ["baas-form-persistence"],
      },
    });
    expect(parsed.modules).toEqual([
      "frontend/framework/nextjs",
      "frontend/rendering/ssg",
      "bridges/web/baas-form-persistence",
      "git/branching/trunk-based",
    ]);
  });

  it("shows >= 3 cherry-pick guardrail warning in Markdown and YAML forms and round-trips YAML via parseFormFile", () => {
    const profile: ProfileConfig = {
      schema_version: 1,
      lang: "id",
      project_name: "TokoMVP",
      summary: "MVP dengan banyak cherry-pick",
      disciplines: {
        web: {
          level: "L2",
          mode: "fullstack",
          cherry_picks: [
            "payment-webhook-integrity",
            "security-hardening-pack",
            "background-jobs-queue",
          ],
        },
      },
      out_dir: "docs/guide",
      spec_dir: "docs/spec",
    };

    const md = generateMarkdownForm(catalog, { profile, lang: "id" });
    expect(md).toContain("Peringatan Guardrail Cherry-Pick");
    expect(md).toContain("- [x] `security`");
    expect(md).toContain("backend/addons/payment-webhooks");

    const yamlText = generateYamlForm(catalog, { profile, lang: "id" });
    expect(yamlText).toContain("# WARNING:");
    expect(yamlText).toContain("payment-webhook-integrity");
    expect(yamlText).toContain("  - backend/addons/payment-webhooks");

    const dir = createTempDir("specforge-yaml-");
    const yamlPath = join(dir, "playbook.form.yaml");
    writeFileSync(yamlPath, yamlText, "utf8");

    const parsed = parseFormFile(yamlPath);
    expect(parsed.format).toBe("yaml");
    expect(parsed.lang).toBe("id");
    expect(parsed.domains).toContain("security");
    expect(parsed.disciplines?.web?.cherry_picks).toEqual([
      "payment-webhook-integrity",
      "security-hardening-pack",
      "background-jobs-queue",
    ]);
    expect(parsed.modules).toContain("backend/addons/payment-webhooks");
    expect(parsed.modules).toContain("backend/jobs/db-backed-queue");
  });

  it("pre-fills preset selections cleanly and rejects empty forms", () => {
    const yamlText = generateYamlForm(catalog, { presetId: "web-l1-static", lang: "en" });
    const parsed = parseFormConfig("playbook.form.yaml", yamlText);
    expect(parsed.preset).toBe("web-l1-static");
    expect(parsed.domains).toEqual(["frontend", "git"]);
    expect(parsed.modules).toEqual([
      "frontend/framework/nextjs",
      "frontend/rendering/ssg",
      "git/branching/trunk-based",
    ]);

    expect(() => parseFormConfig("PLAYBOOK_FORM.md", "# Empty form\n- out_dir: `docs/guide`\n")).toThrow(
      /no checked domains/,
    );
  });
});

describe("validateCatalog integrity checks", () => {
  it("passes cleanly on the fixture catalog (both by path and Catalog instance)", () => {
    const byPath = validateCatalog(FIXTURE_ROOT);
    expect(byPath.ok).toBe(true);
    expect(byPath.errors).toEqual([]);
    expect(byPath.disciplineCount).toBe(2);
    expect(byPath.presetCount).toBe(1);

    const byCatalog = validateCatalog(catalog);
    expect(byCatalog.ok).toBe(true);
    expect(byCatalog.errors).toEqual([]);
  });

  it("detects broken requires/conflicts/auto_include references and auto_include cycles", () => {
    const root = cloneFixtureCatalog();

    writeFileSync(
      join(root, "modules", "shared", "git", "branching", "cycle-a.md"),
      [
        "---",
        "id: git/branching/cycle-a",
        "domain: git",
        "group: branching",
        "title: Cycle A",
        "description: Test cycle A.",
        "order: 90",
        "disciplines: [shared]",
        "requires: [missing:capability]",
        "conflicts: [nonexistent/module]",
        "auto_include: [git/branching/cycle-b]",
        "---",
        "",
        "## Cycle A",
        "Body.",
        "",
        "<!-- checklist -->",
        "- Check A",
        "",
      ].join("\n"),
      "utf8",
    );

    writeFileSync(
      join(root, "modules", "shared", "git", "branching", "cycle-b.md"),
      [
        "---",
        "id: git/branching/cycle-b",
        "domain: git",
        "group: branching",
        "title: Cycle B",
        "description: Test cycle B.",
        "order: 91",
        "disciplines: [shared]",
        "auto_include: [git/branching/cycle-a]",
        "---",
        "",
        "## Cycle B",
        "Body.",
        "",
        "<!-- checklist -->",
        "- Check B",
        "",
      ].join("\n"),
      "utf8",
    );

    const report = validateCatalog(root);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.code === "broken_reference" && e.message.includes("missing:capability"))).toBe(true);
    expect(report.errors.some((e) => e.code === "broken_reference" && e.message.includes("nonexistent/module"))).toBe(true);
    expect(report.errors.some((e) => e.code === "auto_include_cycle")).toBe(true);
  });

  it("detects invalid min_level > max_level and unbalanced level directives", () => {
    const root = cloneFixtureCatalog();

    writeFileSync(
      join(root, "modules", "shared", "git", "branching", "bad-levels.md"),
      [
        "---",
        "id: git/branching/bad-levels",
        "domain: git",
        "group: branching",
        "title: Bad Levels",
        "description: Invalid bounds.",
        "order: 92",
        "disciplines: [shared]",
        "min_level: L4",
        "max_level: L2",
        "---",
        "",
        "## Bad Levels",
        "Body.",
        "",
        "<!-- checklist -->",
        "- Check",
        "",
      ].join("\n"),
      "utf8",
    );

    writeFileSync(
      join(root, "modules", "shared", "git", "branching", "unclosed-level.md"),
      [
        "---",
        "id: git/branching/unclosed-level",
        "domain: git",
        "group: branching",
        "title: Unclosed Level",
        "description: Unbalanced directive.",
        "order: 93",
        "disciplines: [shared]",
        "---",
        "",
        "## Unclosed",
        "<!-- level: L3+ -->",
        "Missing close tag.",
        "",
        "<!-- checklist -->",
        "- Check",
        "",
      ].join("\n"),
      "utf8",
    );

    const report = validateCatalog(root);
    expect(report.ok).toBe(false);
    expect(
      report.errors.some(
        (e) => e.code === "invalid_module" && e.message.includes("min_level must be less than or equal to max_level"),
      ),
    ).toBe(true);
    expect(
      report.errors.some(
        (e) => e.code === "invalid_module" && e.message.includes("Unclosed <!-- level: ... -->"),
      ),
    ).toBe(true);
  });

  it("detects EN/ID SPEC template parity mismatch, broken capability refs, and invalid presets", () => {
    const root = cloneFixtureCatalog();

    // Break EN/ID parity
    unlinkSync(join(root, "disciplines", "web", "templates", "spec", "id", "OPS_SPEC.md.tmpl"));

    // Break capability module reference
    writeFileSync(
      join(root, "disciplines", "web", "capabilities.yaml"),
      [
        "discipline: web",
        "guardrail:",
        "  warning_threshold: 3",
        "capabilities:",
        "  - id: broken-cap",
        "    title: { en: Broken, id: Rusak }",
        "    description: { en: Broken cap, id: Cap rusak }",
        "    why_it_matters: { en: Test, id: Tes }",
        "    from_level: L2",
        "    allowed_base_levels: [L1]",
        "    unlock_modules: [backend/does-not-exist]",
        "",
      ].join("\n"),
      "utf8",
    );

    // Add a preset that fails resolution (react-vite conflicts with ssr)
    writeFileSync(
      join(root, "disciplines", "web", "presets", "web-broken.yaml"),
      [
        "id: web-broken",
        "discipline: web",
        "level: L2",
        "mode: fullstack",
        "title: { en: Broken Preset, id: Preset Rusak }",
        "description: { en: Conflicting stack, id: Stack bentrok }",
        "domains: [frontend, git]",
        "modules:",
        "  - frontend/framework/react-vite",
        "  - frontend/rendering/ssr",
        "",
      ].join("\n"),
      "utf8",
    );

    const report = validateCatalog(root);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.code === "spec_template_parity" && e.message.includes("OPS_SPEC.md.tmpl"))).toBe(true);
    expect(report.errors.some((e) => e.code === "broken_capability_ref" && e.message.includes("backend/does-not-exist"))).toBe(true);
    expect(report.errors.some((e) => e.code === "preset_resolution" && e.message.includes("web-broken"))).toBe(true);
  });
});
