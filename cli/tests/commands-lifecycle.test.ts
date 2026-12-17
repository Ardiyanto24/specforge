import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { runInit } from "../src/commands/init.js";
import { runKickoff } from "../src/commands/kickoff.js";
import { runReconfigure } from "../src/commands/reconfigure.js";
import { runStart } from "../src/commands/start.js";
import { runUpdate } from "../src/commands/update.js";
import { readManifest, readProfile, writeProfile } from "../src/core/generators.js";
import { createProgram } from "../src/index.js";
import type { CommandIO } from "../src/ui/format.js";
import type { PromptAdapter } from "../src/ui/wizard.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURE_ROOT = resolve(__dirname, "fixtures", "catalog");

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

describe("init, update, and reconfigure lifecycle commands", () => {
  it("supports init --preset --dry-run (writes nothing) and actual init with AGENTS.md preservation", async () => {
    const projectRoot = createTempDir("specforge-init-preset-");

    const memDry = createMemoryIO();
    const dryCode = await runInit({
      projectRoot,
      catalogDir: FIXTURE_ROOT,
      preset: "web-l1-static",
      dryRun: true,
      io: memDry.io,
    });
    expect(dryCode).toBe(0);
    expect(memDry.out.join("\n")).toContain("Dry run");
    expect(existsSync(join(projectRoot, "docs", "guide", "FRONTEND_GUIDE.md"))).toBe(false);
    expect(existsSync(join(projectRoot, "AGENTS.md"))).toBe(false);

    const memInit = createMemoryIO();
    const initCode = await runInit({
      projectRoot,
      catalogDir: FIXTURE_ROOT,
      preset: "web-l1-static",
      io: memInit.io,
    });
    expect(initCode).toBe(0);
    expect(existsSync(join(projectRoot, "docs", "guide", "FRONTEND_GUIDE.md"))).toBe(true);
    expect(existsSync(join(projectRoot, "docs", "guide", "GIT_GUIDE.md"))).toBe(true);
    expect(existsSync(join(projectRoot, "AGENTS.md"))).toBe(true);
    expect(existsSync(join(projectRoot, ".playbook", "manifest.json"))).toBe(true);

    writeFileSync(join(projectRoot, "AGENTS.md"), "# Custom Agents Rules\n", "utf8");
    const memReinit = createMemoryIO();
    expect(
      await runInit({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        preset: "web-l1-static",
        io: memReinit.io,
      }),
    ).toBe(0);
    expect(readFileSync(join(projectRoot, "AGENTS.md"), "utf8")).toBe("# Custom Agents Rules\n");

    const memForced = createMemoryIO();
    expect(
      await runInit({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        preset: "web-l1-static",
        forceAgents: true,
        io: memForced.io,
      }),
    ).toBe(0);
    expect(readFileSync(join(projectRoot, "AGENTS.md"), "utf8")).toContain("# AGENTS.md");
  });

  it("supports interactive wizard init via injectable PromptAdapter", async () => {
    const projectRoot = createTempDir("specforge-init-wiz-");
    const selectQueue = ["preset:web-l1-static"];
    const textQueue = ["docs/guide"];
    const cancelSym = Symbol("cancel");

    const prompts: PromptAdapter = {
      intro: () => {},
      outro: () => {},
      note: () => {},
      cancel: () => {},
      isCancel: (v): v is symbol => v === cancelSym,
      select: async <T extends string>(): Promise<T | symbol> => selectQueue.shift() as T,
      multiselect: async <T extends string>(): Promise<T[] | symbol> => [],
      text: async () => textQueue.shift() ?? "docs/guide",
    };

    const mem = createMemoryIO();
    const code = await runInit({
      projectRoot,
      catalogDir: FIXTURE_ROOT,
      prompts,
      io: mem.io,
    });
    expect(code).toBe(0);
    expect(readManifest(projectRoot)?.preset).toBe("web-l1-static");
  });

  it("supports toggling --cherry-pick, switching --lang, and upgrading L3 -> L4 with docs/adr/ scaffolding", async () => {
    const projectRoot = createTempDir("specforge-reconf-");
    const memInit = createMemoryIO();
    expect(
      await runInit({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        discipline: "web",
        level: "L2",
        mode: "fullstack",
        domains: "frontend,backend,database,git",
        modules: "frontend/framework/nextjs,frontend/rendering/ssr,backend/framework/go-echo,database/engine/postgres-vps,database/access/go-sqlc,git/branching/trunk-based",
        lang: "en",
        io: memInit.io,
      }),
    ).toBe(0);

    // Toggle cherry-pick ON (security-hardening-pack unlocks security domain + SECURITY_SPEC.md)
    const memCpOn = createMemoryIO();
    expect(
      await runReconfigure({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        cherryPick: "security-hardening-pack",
        io: memCpOn.io,
      }),
    ).toBe(0);
    expect(readManifest(projectRoot)?.disciplines.web?.cherry_picks).toEqual(["security-hardening-pack"]);
    expect(existsSync(join(projectRoot, "docs", "guide", "SECURITY_GUIDE.md"))).toBe(true);
    expect(existsSync(join(projectRoot, "docs", "spec", "SECURITY_SPEC.md"))).toBe(true);

    // Toggle cherry-pick OFF and switch lang to id
    const memCpOff = createMemoryIO();
    expect(
      await runReconfigure({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        cherryPick: "security-hardening-pack",
        lang: "id",
        io: memCpOff.io,
      }),
    ).toBe(0);
    expect(readManifest(projectRoot)?.disciplines.web?.cherry_picks).toEqual([]);
    expect(readManifest(projectRoot)?.lang).toBe("id");
    expect(readProfile(projectRoot)?.lang).toBe("id");

    // Upgrade to L4: scaffolds docs/adr/ and regenerates AGENTS.md only when --force-agents is passed
    const memL4 = createMemoryIO();
    expect(
      await runReconfigure({
        projectRoot,
        catalogDir: FIXTURE_ROOT,
        level: "L4",
        forceAgents: true,
        io: memL4.io,
      }),
    ).toBe(0);
    expect(readManifest(projectRoot)?.disciplines.web?.level).toBe("L4");
    expect(existsSync(join(projectRoot, "docs", "adr", "README.md"))).toBe(true);
    expect(readFileSync(join(projectRoot, "AGENTS.md"), "utf8")).toContain("docs/adr/");
    expect(readFileSync(join(projectRoot, "docs", "guide", "FRONTEND_GUIDE.md"), "utf8")).toContain(
      "Enterprise Frontend Governance",
    );
  });

  it.each(["en", "id"] as const)(
    "runs full fixture E2E smoke test: start -> kickoff -> init -> update -> reconfigure --level L3 non-destructively (%s)",
    async (lang) => {
      const projectRoot = createTempDir(`specforge-e2e-${lang}-`);
      const mem = createMemoryIO();

      // 1. start
      expect(
        runStart({
          projectRoot,
          catalogDir: FIXTURE_ROOT,
          lang,
          io: mem.io,
        }),
      ).toBe(0);
      expect(existsSync(join(projectRoot, ".playbook", "DISCOVERY_GUIDE.md"))).toBe(true);

      // 2. Discovery writes .playbook/profile.yaml (L2 MVP)
      writeProfile(projectRoot, {
        schema_version: 1,
        lang,
        project_name: "CommerceMVP",
        summary: "Dynamic MVP store",
        disciplines: {
          web: {
            level: "L2",
            mode: "fullstack",
            cherry_picks: [],
          },
        },
        out_dir: "docs/guide",
        spec_dir: "docs/spec",
      });

      // 3. kickoff
      expect(
        runKickoff({
          projectRoot,
          catalogDir: FIXTURE_ROOT,
          lang,
          io: mem.io,
        }),
      ).toBe(0);

      const formPath = join(projectRoot, ".playbook", "PLAYBOOK_FORM.md");
      const checklistPath = join(projectRoot, ".playbook", "SPEC_CHECKLIST.md");
      const projectSpecPath = join(projectRoot, "docs", "spec", "PROJECT_SPEC.md");
      expect(existsSync(formPath)).toBe(true);
      expect(existsSync(checklistPath)).toBe(true);
      expect(existsSync(projectSpecPath)).toBe(true);
      expect(existsSync(join(projectRoot, "docs", "spec", "FEATURE_SPEC.md"))).toBe(false);

      // User checks agreed L2 options in PLAYBOOK_FORM.md
      const rawForm = readFileSync(formPath, "utf8");
      const filledForm = rawForm
        .replace("- [ ] `frontend/framework/nextjs`", "- [x] `frontend/framework/nextjs`")
        .replace("- [ ] `frontend/rendering/ssr`", "- [x] `frontend/rendering/ssr`")
        .replace("- [ ] `backend/framework/go-echo`", "- [x] `backend/framework/go-echo`")
        .replace("- [ ] `database/engine/postgres-vps`", "- [x] `database/engine/postgres-vps`")
        .replace("- [ ] `database/access/go-sqlc`", "- [x] `database/access/go-sqlc`")
        .replace("- [ ] `git/branching/trunk-based`", "- [x] `git/branching/trunk-based`");
      writeFileSync(formPath, filledForm, "utf8");

      // 4. init --config .playbook/PLAYBOOK_FORM.md
      expect(
        await runInit({
          projectRoot,
          catalogDir: FIXTURE_ROOT,
          config: ".playbook/PLAYBOOK_FORM.md",
          lang,
          io: mem.io,
        }),
      ).toBe(0);

      const agentsPath = join(projectRoot, "AGENTS.md");
      const feGuidePath = join(projectRoot, "docs", "guide", "FRONTEND_GUIDE.md");
      expect(existsSync(agentsPath)).toBe(true);
      expect(existsSync(feGuidePath)).toBe(true);
      expect(readFileSync(feGuidePath, "utf8")).toContain("Dynamic State & Form Boundaries");
      expect(readFileSync(feGuidePath, "utf8")).not.toContain("URL State & Production Hardening");

      // User customizes docs/spec/PROJECT_SPEC.md and AGENTS.md
      const customSpec = `# Custom ${lang} PROJECT_SPEC\nLocked business decision.\n`;
      const customAgents = `# Custom ${lang} AGENTS.md\nDo not overwrite.\n`;
      writeFileSync(projectSpecPath, customSpec, "utf8");
      writeFileSync(agentsPath, customAgents, "utf8");

      // 5. update (non-destructive)
      expect(
        runUpdate({
          projectRoot,
          catalogDir: FIXTURE_ROOT,
          lang,
          io: mem.io,
        }),
      ).toBe(0);
      expect(readFileSync(projectSpecPath, "utf8")).toBe(customSpec);
      expect(readFileSync(agentsPath, "utf8")).toBe(customAgents);

      // 6. reconfigure --level L3 (non-destructive upgrade)
      const memReconf = createMemoryIO();
      expect(
        await runReconfigure({
          projectRoot,
          catalogDir: FIXTURE_ROOT,
          level: "L3",
          lang,
          io: memReconf.io,
        }),
      ).toBe(0);

      // Existing human files preserved intact
      expect(readFileSync(projectSpecPath, "utf8")).toBe(customSpec);
      expect(readFileSync(agentsPath, "utf8")).toBe(customAgents);
      expect(memReconf.out.join("\n")).toContain("--force-agents");

      // Newly required L3 SPEC files scaffolded
      for (const specName of [
        "FEATURE_SPEC.md",
        "FRONTEND_SPEC.md",
        "BACKEND_SPEC.md",
        "DATABASE_SPEC.md",
        "SECURITY_SPEC.md",
        "OBSERVABILITY_SPEC.md",
        "OPS_SPEC.md",
      ]) {
        expect(existsSync(join(projectRoot, "docs", "spec", specName))).toBe(true);
      }

      // Profile & manifest upgraded to L3, all 7 guides compiled with L3 depth blocks
      expect(readProfile(projectRoot)?.disciplines.web?.level).toBe("L3");
      expect(readManifest(projectRoot)?.disciplines.web?.level).toBe("L3");
      expect(readManifest(projectRoot)?.domains).toEqual([
        "frontend",
        "backend",
        "database",
        "security",
        "observability",
        "git",
        "ops",
      ]);
      expect(readFileSync(feGuidePath, "utf8")).toContain("URL State & Production Hardening");
      expect(existsSync(join(projectRoot, "docs", "guide", "SECURITY_GUIDE.md"))).toBe(true);
      expect(existsSync(join(projectRoot, "docs", "guide", "OBSERVABILITY_GUIDE.md"))).toBe(true);
      expect(existsSync(join(projectRoot, "docs", "guide", "OPS_GUIDE.md"))).toBe(true);

      // Checklist & form regenerated for L3 while preserving previously selected modules
      expect(readFileSync(checklistPath, "utf8")).toContain("L3");
      const upgradedForm = readFileSync(formPath, "utf8");
      expect(upgradedForm).toContain("- level: `L3`");
      expect(upgradedForm).toContain("- [x] `frontend/framework/nextjs`");
      expect(upgradedForm).toContain("- [x] `backend/framework/go-echo`");
      expect(upgradedForm).toContain("- [x] `database/engine/postgres-vps`");
    },
  );
});

describe("Commander root CLI program", () => {
  it("registers all 8 subcommands and supports global --lang option", () => {
    const program = createProgram(createMemoryIO().io);
    const commandNames = program.commands.map((cmd) => cmd.name());
    expect(commandNames).toEqual([
      "start",
      "kickoff",
      "form",
      "init",
      "update",
      "reconfigure",
      "list",
      "validate",
    ]);

    const helpText = program.helpInformation();
    expect(helpText).toContain("--lang <lang>");
  });
});
