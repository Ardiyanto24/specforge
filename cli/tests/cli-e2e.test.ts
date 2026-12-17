import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resolvePackageRoot } from "../src/core/paths.js";

const REPO_ROOT = resolvePackageRoot();
const BIN_PATH = join(REPO_ROOT, "cli", "dist", "index.js");
const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function runBin(args: string[], cwd: string): string {
  return execFileSync(process.execPath, [BIN_PATH, ...args], {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      NO_COLOR: "1",
    },
  });
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("compiled CLI bundle (cli/dist/index.js) E2E", () => {
  it("lists all 8 subcommands, validates the full catalog, and queries list in EN and ID", () => {
    const dir = createTempDir("specforge-cli-meta-");

    const help = runBin(["--help"], dir);
    for (const cmd of ["start", "kickoff", "form", "init", "update", "reconfigure", "list", "validate"]) {
      expect(help).toContain(cmd);
    }

    const valJson = JSON.parse(runBin(["validate", "--json"], dir)) as {
      ok: boolean;
      moduleCount: number;
      presetCount: number;
    };
    expect(valJson.ok).toBe(true);
    expect(valJson.moduleCount).toBe(222);
    expect(valJson.presetCount).toBe(6);

    const listPresets = runBin(["list", "--presets"], dir);
    expect(listPresets).toContain("web-l1-astro-static");
    expect(listPresets).toContain("web-l4-enterprise-multi-tenant");

    const listL1Json = JSON.parse(
      runBin(["list", "--discipline", "web", "--level", "L1", "--lang", "id", "--json"], dir),
    ) as {
      lang: string;
      cherryPicks: Array<{ id: string }>;
      modules: Array<{ id: string }>;
    };
    expect(listL1Json.lang).toBe("id");
    expect(listL1Json.cherryPicks.map((c) => c.id)).toEqual(["baas-form-persistence"]);
    expect(listL1Json.modules.some((m) => m.id === "frontend/rendering/ssr")).toBe(false);
  });

  it("runs full EN lifecycle: start -> profile -> kickoff -> form -> init -> update -> non-destructive L2->L3->L4 reconfigure", () => {
    const dir = createTempDir("specforge-cli-e2e-en-");

    // 1. start
    const startOut = runBin(["start"], dir);
    expect(startOut).toContain("DISCOVERY_GUIDE.md");
    expect(readFileSync(join(dir, ".playbook", "DISCOVERY_GUIDE.md"), "utf8")).toContain(
      "why this decision matters",
    );

    // 2. write .playbook/profile.yaml (L2 fullstack)
    mkdirSync(join(dir, ".playbook"), { recursive: true });
    writeFileSync(
      join(dir, ".playbook", "profile.yaml"),
      [
        "schema_version: 1",
        "lang: en",
        'project_name: "ShopLite"',
        'summary: "Lite MVP storefront"',
        "disciplines:",
        "  web:",
        "    level: L2",
        "    mode: fullstack",
        "    cherry_picks: []",
        "out_dir: docs/guide",
        "spec_dir: docs/spec",
        "",
      ].join("\n"),
      "utf8",
    );

    // 3. kickoff
    runBin(["kickoff"], dir);
    expect(existsSync(join(dir, ".playbook", "SPEC_CHECKLIST.md"))).toBe(true);
    expect(existsSync(join(dir, ".playbook", "PLAYBOOK_FORM.md"))).toBe(true);
    expect(existsSync(join(dir, "docs", "spec", "PROJECT_SPEC.md"))).toBe(true);
    expect(existsSync(join(dir, "docs", "spec", "SECURITY_SPEC.md"))).toBe(false);

    // 4. standalone form (md, yaml, web)
    runBin(["form", "--format", "yaml", "--out", "custom.form.yaml", "--level", "L2"], dir);
    expect(existsSync(join(dir, "custom.form.yaml"))).toBe(true);
    runBin(["form", "--format", "web", "--out", "configurator.html"], dir);
    expect(readFileSync(join(dir, "configurator.html"), "utf8")).toContain("<!DOCTYPE html>");

    // 5. init --dry-run (writes nothing) then init from L2 preset
    const dryOut = runBin(["init", "--preset", "web-l2-hono-turso-serverless", "--dry-run"], dir);
    expect(dryOut).toContain("Dry run");
    expect(existsSync(join(dir, "AGENTS.md"))).toBe(false);

    runBin(["init", "--preset", "web-l2-hono-turso-serverless", "--yes"], dir);
    expect(existsSync(join(dir, "AGENTS.md"))).toBe(true);
    expect(existsSync(join(dir, ".playbook", "manifest.json"))).toBe(true);
    expect(existsSync(join(dir, "docs", "guide", "FRONTEND_GUIDE.md"))).toBe(true);

    // Customize docs/spec/PROJECT_SPEC.md and AGENTS.md to verify non-destructive protection
    writeFileSync(join(dir, "docs", "spec", "PROJECT_SPEC.md"), "# Human L2 Spec Decisions\n", "utf8");
    writeFileSync(join(dir, "AGENTS.md"), "# Custom Team AGENTS\n", "utf8");

    // 6. update preserves both custom spec and AGENTS.md
    runBin(["update"], dir);
    expect(readFileSync(join(dir, "docs", "spec", "PROJECT_SPEC.md"), "utf8")).toBe(
      "# Human L2 Spec Decisions\n",
    );
    expect(readFileSync(join(dir, "AGENTS.md"), "utf8")).toBe("# Custom Team AGENTS\n");

    // 7. reconfigure L2 -> L3 upgrade: scaffolds missing L3 specs, preserves PROJECT_SPEC.md & AGENTS.md
    runBin(["reconfigure", "--level", "L3", "--domains", "frontend,backend,database,security,observability,git,ops", "--yes"], dir);
    expect(readFileSync(join(dir, "docs", "spec", "PROJECT_SPEC.md"), "utf8")).toBe(
      "# Human L2 Spec Decisions\n",
    );
    expect(existsSync(join(dir, "docs", "spec", "FEATURE_SPEC.md"))).toBe(true);
    expect(existsSync(join(dir, "docs", "spec", "SECURITY_SPEC.md"))).toBe(true);
    expect(existsSync(join(dir, "docs", "spec", "OBSERVABILITY_SPEC.md"))).toBe(true);
    expect(existsSync(join(dir, "docs", "guide", "SECURITY_GUIDE.md"))).toBe(true);
    expect(existsSync(join(dir, "docs", "guide", "OBSERVABILITY_GUIDE.md"))).toBe(true);
    expect(readFileSync(join(dir, "AGENTS.md"), "utf8")).toBe("# Custom Team AGENTS\n");
    expect(readFileSync(join(dir, ".playbook", "profile.yaml"), "utf8")).toContain("level: L3");

    // 8. reconfigure L3 -> L4 with --force-agents: scaffolds docs/adr/ and regenerates AGENTS.md
    runBin(["reconfigure", "--level", "L4", "--force-agents", "--yes"], dir);
    expect(existsSync(join(dir, "docs", "adr"))).toBe(true);
    const updatedAgents = readFileSync(join(dir, "AGENTS.md"), "utf8");
    expect(updatedAgents).not.toBe("# Custom Team AGENTS\n");
    expect(updatedAgents).toContain("SECURITY_GUIDE.md");
    expect(updatedAgents).toContain("docs/adr/");
    expect(readFileSync(join(dir, "docs", "spec", "PROJECT_SPEC.md"), "utf8")).toBe(
      "# Human L2 Spec Decisions\n",
    );
  });

  it("supports Indonesian (--lang id) across start, kickoff, and init end-to-end", () => {
    const dir = createTempDir("specforge-cli-e2e-id-");

    runBin(["start", "--lang", "id"], dir);
    expect(readFileSync(join(dir, ".playbook", "DISCOVERY_GUIDE.md"), "utf8")).toContain(
      "Panduan Discovery Proyek",
    );

    runBin(["kickoff", "--preset", "web-l1-astro-static", "--lang", "id"], dir);
    expect(readFileSync(join(dir, ".playbook", "SPEC_CHECKLIST.md"), "utf8")).toContain(
      "`[Putusan]`",
    );
    expect(readFileSync(join(dir, "docs", "spec", "PROJECT_BRIEF.md"), "utf8")).toContain(
      "Tujuan Situs & Target Audiens",
    );

    runBin(["init", "--config", ".playbook/PLAYBOOK_FORM.md", "--lang", "id"], dir);
    const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
    expect(agents).toContain("Bahasa Indonesia");
    expect(agents).toContain("PROJECT_BRIEF.md");
    expect(agents).toContain("FRONTEND_GUIDE.md");
  });
});
