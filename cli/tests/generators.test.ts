import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { loadCatalog } from "../src/core/catalog.js";
import { compileGuides } from "../src/core/compiler.js";
import {
  readManifest,
  readProfile,
  renderAgentsMd,
  writeAgentsMd,
  writeGeneratedGuides,
  writeManifest,
  writeProfile,
} from "../src/core/generators.js";
import { resolveSelection } from "../src/core/resolver.js";
import { writeSpecTemplates } from "../src/core/spec-templates.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURE_ROOT = resolve(__dirname, "fixtures", "catalog");
const catalog = loadCatalog(FIXTURE_ROOT);

const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "specforge-proj-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("profile and manifest persistence (.playbook/)", () => {
  it("writes and reads .playbook/profile.yaml with LF endings and Zod validation", () => {
    const projectRoot = createTempProject();
    expect(readProfile(projectRoot)).toBeNull();

    const writtenPath = writeProfile(projectRoot, {
      schema_version: 1,
      lang: "id",
      project_name: "TokoKu Commerce",
      summary: "B2C commerce platform",
      disciplines: {
        web: {
          level: "L3",
          mode: "fullstack",
          exposure: "public-standard",
          cherry_picks: [],
        },
      },
      out_dir: "./docs/guide/",
      spec_dir: ".\\docs\\spec\\",
    });

    const raw = readFileSync(writtenPath, "utf8");
    expect(raw).not.toContain("\r\n");
    expect(raw.endsWith("\n")).toBe(true);

    const loaded = readProfile(projectRoot);
    expect(loaded).toEqual({
      schema_version: 1,
      lang: "id",
      project_name: "TokoKu Commerce",
      summary: "B2C commerce platform",
      disciplines: {
        web: {
          level: "L3",
          mode: "fullstack",
          exposure: "public-standard",
          cherry_picks: [],
        },
      },
      out_dir: "docs/guide",
      spec_dir: "docs/spec",
    });

    writeFileSync(writtenPath, "schema_version: 99\n", "utf8");
    expect(() => readProfile(projectRoot)).toThrow(/Invalid profile schema/);
  });

  it("writes and reads .playbook/manifest.json with canonical domain ordering", () => {
    const projectRoot = createTempProject();
    expect(readManifest(projectRoot)).toBeNull();

    const manifestPath = writeManifest(projectRoot, {
      schemaVersion: 1,
      catalogVersion: "1.0.0",
      lang: "en",
      outDir: "./docs/guide/",
      specDir: "./docs/spec/",
      disciplines: { web: { level: "L1", mode: "static", cherry_picks: [] } },
      domains: ["git", "frontend"],
      preset: "web-l1-static",
      selected: ["frontend/framework/nextjs", "frontend/rendering/ssg"],
      resolved: ["frontend/_core", "frontend/framework/nextjs", "frontend/rendering/ssg", "git/_core"],
    });

    const raw = readFileSync(manifestPath, "utf8");
    expect(raw).not.toContain("\r\n");

    const loaded = readManifest(projectRoot);
    expect(loaded?.domains).toEqual(["frontend", "git"]);
    expect(loaded?.outDir).toBe("docs/guide");
    expect(loaded?.specDir).toBe("docs/spec");

    writeFileSync(manifestPath, "{ not json", "utf8");
    expect(() => readManifest(projectRoot)).toThrow(/Invalid JSON/);
  });

  it("writes compiled guides and tracks unchanged files on re-run", () => {
    const projectRoot = createTempProject();
    const resolved = resolveSelection(catalog, {
      disciplines: { web: { level: "L1", mode: "static" } },
      activeDomains: ["frontend", "git"],
      selectedModuleIds: ["frontend/framework/nextjs", "frontend/rendering/ssg"],
    });
    const guides = compileGuides({ resolved, catalogVersion: catalog.version });

    const first = writeGeneratedGuides(projectRoot, "docs/guide", guides);
    expect(first.written).toHaveLength(2);
    expect(first.unchanged).toHaveLength(0);

    const second = writeGeneratedGuides(projectRoot, "docs/guide", guides);
    expect(second.written).toHaveLength(0);
    expect(second.unchanged).toHaveLength(2);
  });
});

describe("writeSpecTemplates (proportional L1-L4 & non-destructive upgrades)", () => {
  it("scaffolds PROJECT_BRIEF.md at L1 in both en and id", () => {
    const enRoot = createTempProject();
    const enRes = writeSpecTemplates({
      projectRoot: enRoot,
      catalog,
      discipline: "web",
      level: "L1",
      domains: ["frontend", "git"],
      lang: "en",
      projectName: "Landing Site",
    });

    expect(enRes.adrDirPath).toBeNull();
    expect(enRes.created.map((p) => basename(p))).toEqual(["PROJECT_BRIEF.md"]);
    expect(readFileSync(enRes.created[0]!, "utf8")).toContain("# Project Brief: Landing Site");

    const idRoot = createTempProject();
    const idRes = writeSpecTemplates({
      projectRoot: idRoot,
      catalog,
      discipline: "web",
      level: "L1",
      domains: ["frontend", "git"],
      lang: "id",
      projectName: "Situs Profil",
    });
    expect(readFileSync(idRes.created[0]!, "utf8")).toContain("# Ringkasan Proyek: Situs Profil");
  });

  it("scaffolds L2 unified spec plus cherry-pick unlocked SECURITY_SPEC.md, and preserves existing specs on L2 -> L3 -> L4 upgrade", () => {
    const projectRoot = createTempProject();

    const l2 = writeSpecTemplates({
      projectRoot,
      catalog,
      discipline: "web",
      level: "L2",
      domains: ["frontend", "backend", "database", "security", "git"],
      cherryPicks: ["security-hardening-pack"],
      lang: "en",
      projectName: "ShopMVP",
    });
    expect(l2.created.map((p) => basename(p))).toEqual(["PROJECT_SPEC.md", "SECURITY_SPEC.md"]);
    expect(l2.adrDirPath).toBeNull();

    const customProjectSpec = join(projectRoot, "docs", "spec", "PROJECT_SPEC.md");
    writeFileSync(customProjectSpec, "# Custom Human-Authored Spec\nKeep this intact!\n", "utf8");

    const l3 = writeSpecTemplates({
      projectRoot,
      catalog,
      discipline: "web",
      level: "L3",
      domains: ["frontend", "backend", "database", "security", "observability", "ops", "git"],
      lang: "en",
      projectName: "ShopMVP",
    });

    expect(l3.skipped.map((p) => basename(p))).toEqual(["PROJECT_SPEC.md", "SECURITY_SPEC.md"]);
    expect(l3.created.map((p) => basename(p))).toEqual([
      "FEATURE_SPEC.md",
      "FRONTEND_SPEC.md",
      "BACKEND_SPEC.md",
      "DATABASE_SPEC.md",
      "OBSERVABILITY_SPEC.md",
      "OPS_SPEC.md",
    ]);
    expect(readFileSync(customProjectSpec, "utf8")).toContain("Keep this intact!");

    const l4 = writeSpecTemplates({
      projectRoot,
      catalog,
      discipline: "web",
      level: "L4",
      domains: ["frontend", "backend", "database", "security", "observability", "ops", "git"],
      lang: "en",
      projectName: "ShopMVP",
    });

    expect(l4.adrDirPath).toBe(join(projectRoot, "docs", "adr"));
    expect(existsSync(join(projectRoot, "docs", "adr", "README.md"))).toBe(true);
    expect(l4.created.map((p) => basename(p))).toEqual(["README.md"]);
    expect(l4.skipped).toHaveLength(8);
    expect(readFileSync(customProjectSpec, "utf8")).toContain("Keep this intact!");

    const forced = writeSpecTemplates({
      projectRoot,
      catalog,
      discipline: "web",
      level: "L4",
      domains: ["frontend", "backend", "database", "security", "observability", "ops", "git"],
      lang: "en",
      projectName: "ShopMVP",
      force: true,
    });
    expect(forced.overwritten).toHaveLength(9);
    expect(readFileSync(customProjectSpec, "utf8")).toContain("# Master Project Spec: ShopMVP");
  });
});

describe("renderAgentsMd and writeAgentsMd", () => {
  it("renders explicit language directives and level-aware SPEC <-> GUIDE routing in en and id", () => {
    const enL2 = renderAgentsMd({
      projectName: "ShopMVP",
      lang: "en",
      outDir: "docs/guide",
      specDir: "docs/spec",
      disciplines: {
        web: { level: "L2", mode: "fullstack", cherry_picks: ["security-hardening-pack"] },
      },
      domains: ["frontend", "backend", "security", "git"],
      domainEffectiveLevels: { frontend: "L2", backend: "L2", security: "L3", git: "L2" },
      catalogVersion: "1.0.0",
    });

    expect(enL2).toContain("Converse with the user and author or update all documents under `docs/spec/` in **English**");
    expect(enL2).toContain("[PROJECT_SPEC.md](./docs/spec/PROJECT_SPEC.md)");
    expect(enL2).toContain("| **Security** | [SECURITY_SPEC.md](./docs/spec/SECURITY_SPEC.md) | [SECURITY_GUIDE.md](./docs/guide/SECURITY_GUIDE.md) |");
    expect(enL2).toContain("| **Git & CI/CD** | *(no SPEC: pure execution guide)* | [GIT_GUIDE.md](./docs/guide/GIT_GUIDE.md) |");

    const idL4 = renderAgentsMd({
      projectName: "PlatformEnterprise",
      lang: "id",
      outDir: "docs/guide",
      specDir: "docs/spec",
      disciplines: {
        web: { level: "L4", mode: "fullstack", cherry_picks: [] },
      },
      domains: ["frontend", "backend", "git"],
      catalogVersion: "1.0.0",
    });

    expect(idL4).toContain("Berkomunikasi dengan pengguna serta tulis atau perbarui seluruh dokumen di `docs/spec/` dalam **Bahasa Indonesia**");
    expect(idL4).toContain("[FEATURE_SPEC.md](./docs/spec/FEATURE_SPEC.md)");
    expect(idL4).toContain("[`docs/adr/`](./docs/adr/)");
    expect(idL4).toContain("| **Frontend** | [FRONTEND_SPEC.md](./docs/spec/FRONTEND_SPEC.md) | [FRONTEND_GUIDE.md](./docs/guide/FRONTEND_GUIDE.md) |");
  });

  it("never overwrites existing AGENTS.md unless force is true", () => {
    const projectRoot = createTempProject();
    const opts = {
      projectName: "SafeApp",
      lang: "en" as const,
      outDir: "docs/guide",
      specDir: "docs/spec",
      disciplines: { web: { level: "L1" as const, mode: "static", cherry_picks: [] } },
      domains: ["frontend", "git"] as const,
      catalogVersion: "1.0.0",
    };

    const created = writeAgentsMd(projectRoot, opts);
    expect(created.status).toBe("created");
    expect(readFileSync(created.path, "utf8")).toContain("[PROJECT_BRIEF.md](./docs/spec/PROJECT_BRIEF.md)");

    writeFileSync(created.path, "# Custom AGENTS Override\n", "utf8");

    const skipped = writeAgentsMd(projectRoot, opts);
    expect(skipped.status).toBe("skipped");
    expect(readFileSync(created.path, "utf8")).toBe("# Custom AGENTS Override\n");

    const overwritten = writeAgentsMd(projectRoot, { ...opts, force: true });
    expect(overwritten.status).toBe("overwritten");
    expect(readFileSync(created.path, "utf8")).toContain("# AGENTS.md (SafeApp)");
  });

  it("rejects path traversal and absolute directories across guide, spec, profile, and manifest writes", () => {
    const projectRoot = createTempProject();
    const badPaths = ["../outside", "docs/../../outside", "/tmp/outside", "C:/outside"];

    for (const bad of badPaths) {
      expect(() =>
        writeGeneratedGuides(projectRoot, bad, [
          {
            domain: "frontend",
            filename: "FRONTEND_GUIDE.md",
            effectiveLevel: "L1",
            moduleIds: ["frontend/_core"],
            content: "# Guide\n",
          },
        ]),
      ).toThrow(/relative path inside the project root/);

      expect(() =>
        writeSpecTemplates({
          projectRoot,
          catalog,
          level: "L1",
          specDir: bad,
        }),
      ).toThrow(/relative path inside the project root/);

      expect(() =>
        writeProfile(projectRoot, {
          schema_version: 1,
          lang: "en",
          project_name: "Unsafe",
          summary: "",
          disciplines: { web: { level: "L1", mode: "static", cherry_picks: [] } },
          out_dir: bad,
          spec_dir: "docs/spec",
        }),
      ).toThrow();
    }
  });
});
