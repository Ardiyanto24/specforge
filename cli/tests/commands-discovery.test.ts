import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { runForm } from "../src/commands/form.js";
import { runKickoff } from "../src/commands/kickoff.js";
import { runList } from "../src/commands/list.js";
import { runStart } from "../src/commands/start.js";
import { runValidate } from "../src/commands/validate.js";
import { loadCatalog } from "../src/core/catalog.js";
import { writeProfile } from "../src/core/generators.js";
import type { CommandIO } from "../src/ui/format.js";
import { runWizard, type PromptAdapter } from "../src/ui/wizard.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURE_ROOT = resolve(__dirname, "fixtures", "catalog");
const catalog = loadCatalog(FIXTURE_ROOT);

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function createMemoryIO(): { io: CommandIO; out: string[]; err: string[] } {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: {
      stdout: (text) => out.push(text),
      stderr: (text) => err.push(text),
    },
    out,
    err,
  };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("start command", () => {
  it("writes .playbook/DISCOVERY_GUIDE.md in en and id non-destructively unless --force", () => {
    const projectRoot = createTempDir("specforge-start-");
    const mem1 = createMemoryIO();

    const code1 = runStart({
      projectRoot,
      catalogDir: FIXTURE_ROOT,
      lang: "en",
      io: mem1.io,
    });
    expect(code1).toBe(0);
    const guidePath = join(projectRoot, ".playbook", "DISCOVERY_GUIDE.md");
    expect(existsSync(guidePath)).toBe(true);
    expect(readFileSync(guidePath, "utf8")).toContain("# Project Discovery Guide");
    expect(mem1.out.join("\n")).toContain("specforge kickoff");

    writeFileSync(guidePath, "# Custom Discovery\n", "utf8");

    const mem2 = createMemoryIO();
    const code2 = runStart({
      projectRoot,
      catalogDir: FIXTURE_ROOT,
      lang: "id",
      io: mem2.io,
    });
    expect(code2).toBe(0);
    expect(readFileSync(guidePath, "utf8")).toBe("# Custom Discovery\n");

    const mem3 = createMemoryIO();
    const code3 = runStart({
      projectRoot,
      catalogDir: FIXTURE_ROOT,
      lang: "id",
      force: true,
      io: mem3.io,
    });
    expect(code3).toBe(0);
    expect(readFileSync(guidePath, "utf8")).toContain("# Panduan Discovery Proyek");
  });
});

describe("kickoff command", () => {
  it("reads .playbook/profile.yaml, emits filtered checklist/form/spec templates, and surfaces >= 3 cherry-pick warning", () => {
    const projectRoot = createTempDir("specforge-kickoff-");
    writeProfile(projectRoot, {
      schema_version: 1,
      lang: "id",
      project_name: "TokoMVP",
      summary: "MVP e-commerce",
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
    });

    const mem = createMemoryIO();
    const code = runKickoff({
      projectRoot,
      catalogDir: FIXTURE_ROOT,
      io: mem.io,
    });

    expect(code).toBe(0);
    expect(mem.out.join("\n")).toContain("cherry-pick");

    const checklistPath = join(projectRoot, ".playbook", "SPEC_CHECKLIST.md");
    const formPath = join(projectRoot, ".playbook", "PLAYBOOK_FORM.md");
    const projectSpecPath = join(projectRoot, "docs", "spec", "PROJECT_SPEC.md");
    const securitySpecPath = join(projectRoot, "docs", "spec", "SECURITY_SPEC.md");

    expect(existsSync(checklistPath)).toBe(true);
    expect(existsSync(formPath)).toBe(true);
    expect(existsSync(projectSpecPath)).toBe(true);
    expect(existsSync(securitySpecPath)).toBe(true);

    expect(readFileSync(checklistPath, "utf8")).toContain("`[Putusan]`");
    expect(readFileSync(formPath, "utf8")).toContain("- lang: `id`");

    // Re-running without --force preserves custom spec edits
    writeFileSync(projectSpecPath, "# Human Edited Spec\n", "utf8");
    const mem2 = createMemoryIO();
    expect(runKickoff({ projectRoot, catalogDir: FIXTURE_ROOT, io: mem2.io })).toBe(0);
    expect(readFileSync(projectSpecPath, "utf8")).toBe("# Human Edited Spec\n");
  });

  it("supports --preset and --discipline/--level overrides without profile.yaml and fails when neither exists", () => {
    const emptyRoot = createTempDir("specforge-kickoff-empty-");
    const memFail = createMemoryIO();
    expect(runKickoff({ projectRoot: emptyRoot, catalogDir: FIXTURE_ROOT, io: memFail.io })).toBe(1);
    expect(memFail.err.join("\n")).toContain("Profile file not found");

    const presetRoot = createTempDir("specforge-kickoff-preset-");
    const memPreset = createMemoryIO();
    const code = runKickoff({
      projectRoot: presetRoot,
      catalogDir: FIXTURE_ROOT,
      preset: "web-l1-static",
      lang: "en",
      io: memPreset.io,
    });
    expect(code).toBe(0);
    expect(existsSync(join(presetRoot, "docs", "spec", "PROJECT_BRIEF.md"))).toBe(true);
    expect(readFileSync(join(presetRoot, ".playbook", "PLAYBOOK_FORM.md"), "utf8")).toContain(
      "- [x] `frontend/framework/nextjs`",
    );
  });
});

describe("form, list, and validate commands", () => {
  it("generates standalone md and yaml forms honoring --preset, --profile, and --lang", () => {
    const projectRoot = createTempDir("specforge-form-cmd-");
    const memMd = createMemoryIO();
    expect(
      runForm({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        format: "md",
        preset: "web-l1-static",
        lang: "en",
        io: memMd.io,
      }),
    ).toBe(0);
    expect(existsSync(join(projectRoot, "PLAYBOOK_FORM.md"))).toBe(true);

    const memYaml = createMemoryIO();
    expect(
      runForm({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        format: "yaml",
        discipline: "web",
        level: "L2",
        lang: "id",
        io: memYaml.io,
      }),
    ).toBe(0);
    const yamlContent = readFileSync(join(projectRoot, "playbook.form.yaml"), "utf8");
    expect(yamlContent).toContain("lang: id");
    expect(yamlContent).toContain("level: L2");

    // kickoff --preset with invalid --level returns exit code 1 cleanly without throwing
    const memBadLevel = createMemoryIO();
    expect(
      runKickoff({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        preset: "web-l1-static",
        level: "L9",
        io: memBadLevel.io,
      }),
    ).toBe(1);
    expect(memBadLevel.err.join("\n")).toContain('Invalid level "L9"');

    // form --cherry-pick honors cherry-picks even without --discipline/--level when profile exists
    writeProfile(projectRoot, {
      schema_version: 1,
      lang: "en",
      project_name: "CherryFormApp",
      summary: "",
      disciplines: { web: { level: "L2", mode: "fullstack", cherry_picks: [] } },
      out_dir: "docs/guide",
      spec_dir: "docs/spec",
    });
    const memCherry = createMemoryIO();
    expect(
      runForm({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        format: "md",
        cherryPick: "security-hardening-pack",
        out: "CHERRY_FORM.md",
        io: memCherry.io,
      }),
    ).toBe(0);
    expect(readFileSync(join(projectRoot, "CHERRY_FORM.md"), "utf8")).toContain(
      "- cherry_picks: `security-hardening-pack`",
    );
  });

  it("lists disciplines, levels, cherry-picks, presets, and modules in text and JSON", () => {
    const memJson = createMemoryIO();
    const code = runList({
      catalogDir: FIXTURE_ROOT,
      discipline: "web",
      level: "L1",
      lang: "id",
      json: true,
      io: memJson.io,
    });
    expect(code).toBe(0);

    const parsed = JSON.parse(memJson.out.join("\n")) as {
      lang: string;
      disciplines: Array<{ id: string }>;
      cherryPicks: Array<{ id: string }>;
      presets: Array<{ id: string }>;
      modules: Array<{ id: string }>;
    };
    expect(parsed.lang).toBe("id");
    expect(parsed.disciplines.map((d) => d.id)).toEqual(["web"]);
    expect(parsed.cherryPicks.map((c) => c.id)).toEqual(["baas-form-persistence"]);
    expect(parsed.presets.map((p) => p.id)).toEqual(["web-l1-static"]);
    expect(parsed.modules.some((m) => m.id === "frontend/rendering/ssr")).toBe(false);

    const memText = createMemoryIO();
    expect(runList({ catalogDir: FIXTURE_ROOT, lang: "en", io: memText.io })).toBe(0);
    expect(memText.out.join("\n")).toContain("Disciplines");
    expect(memText.out.join("\n")).toContain("Cherry-Pick Capabilities");

    const memPresetsOnly = createMemoryIO();
    expect(
      runList({ catalogDir: FIXTURE_ROOT, presets: true, lang: "en", io: memPresetsOnly.io }),
    ).toBe(0);
    const presetsOut = memPresetsOnly.out.join("\n");
    expect(presetsOut).toContain("Presets");
    expect(presetsOut).toContain("web-l1-static");
    expect(presetsOut).not.toContain("Modules");
  });

  it("validates fixture catalog (exit 0) and fails cleanly on broken catalog (exit 1)", () => {
    const memOk = createMemoryIO();
    expect(runValidate({ catalogDir: FIXTURE_ROOT, lang: "en", io: memOk.io })).toBe(0);
    expect(memOk.out.join("\n")).toContain("Catalog valid");

    const brokenRoot = createTempDir("specforge-broken-cat-");
    cpSync(FIXTURE_ROOT, brokenRoot, { recursive: true });
    unlinkSync(join(brokenRoot, "disciplines", "web", "templates", "spec", "id", "OPS_SPEC.md.tmpl"));

    const memBad = createMemoryIO();
    expect(runValidate({ catalogDir: brokenRoot, lang: "en", io: memBad.io })).toBe(1);
    expect(memBad.err.join("\n")).toContain("spec_template_parity");
  });
});

describe("interactive wizard with injectable PromptAdapter", () => {
  it("completes a custom L1 wizard flow deterministically and supports cancellation", async () => {
    const selectQueue: string[] = [
      "custom",
      "web",
      "L1",
      "frontend/framework/nextjs",
      "frontend/rendering/ssg",
      "git/branching/trunk-based",
    ];
    const multiselectQueue: string[][] = [
      [],
      ["frontend", "git"],
    ];
    const textQueue: string[] = ["docs/guide", "docs/spec"];
    const cancelSym = Symbol("cancel");

    const adapter: PromptAdapter = {
      intro: () => {},
      outro: () => {},
      note: () => {},
      cancel: () => {},
      isCancel: (v): v is symbol => v === cancelSym,
      select: async <T extends string>(): Promise<T | symbol> => selectQueue.shift() as T,
      multiselect: async <T extends string>(): Promise<T[] | symbol> =>
        multiselectQueue.shift() as T[],
      text: async () => textQueue.shift() ?? "",
    };

    const result = await runWizard(catalog, {
      mode: "init",
      lang: "en",
      prompts: adapter,
    });

    expect(result).toEqual({
      disciplines: {
        web: {
          level: "L1",
          mode: "static",
          cherry_picks: [],
        },
      },
      domains: ["frontend", "git"],
      preset: null,
      selected: [
        "frontend/framework/nextjs",
        "frontend/rendering/ssg",
        "git/branching/trunk-based",
      ],
      outDir: "docs/guide",
      specDir: "docs/spec",
    });

    const cancelAdapter: PromptAdapter = {
      ...adapter,
      select: async () => cancelSym,
    };
    const cancelled = await runWizard(catalog, { mode: "init", prompts: cancelAdapter });
    expect(cancelled).toBeNull();
  });
});
