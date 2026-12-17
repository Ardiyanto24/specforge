import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runInit } from "../src/commands/init.js";
import { runKickoff } from "../src/commands/kickoff.js";
import { runUpdate } from "../src/commands/update.js";
import { loadCatalog } from "../src/core/catalog.js";
import { readManifest } from "../src/core/generators.js";
import { resolvePackageRoot } from "../src/core/paths.js";
import { DOMAIN_GUIDE_FILES, DOMAIN_SPEC_FILES, isSpecDomain } from "../src/core/schema.js";
import type { CommandIO } from "../src/ui/format.js";

const REPO_ROOT = resolvePackageRoot();
const catalog = loadCatalog(REPO_ROOT);
const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function captureIO(): { io: CommandIO; out: string[]; err: string[] } {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: { stdout: (t) => out.push(t), stderr: (t) => err.push(t) },
    out,
    err,
  };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("all 6 Web presets end-to-end compilation (L1 to L4)", () => {
  it("contains the exact 6 official presets from ARSITEKTUR_SPECFORGE §5", () => {
    expect(catalog.presets.map((p) => p.config.id)).toEqual([
      "web-l1-astro-static",
      "web-l2-hono-turso-serverless",
      "web-l2-nextjs-supabase-mvp",
      "web-l3-fastapi-nextjs-pg",
      "web-l3-go-nextjs-pg-vps",
      "web-l4-enterprise-multi-tenant",
    ]);
  });

  const expectedShapes: Record<
    string,
    {
      level: "L1" | "L2" | "L3" | "L4";
      specFiles: string[];
      guideCount: number;
      hasAdrDir: boolean;
    }
  > = {
    "web-l1-astro-static": {
      level: "L1",
      specFiles: ["PROJECT_BRIEF.md"],
      guideCount: 2,
      hasAdrDir: false,
    },
    "web-l2-nextjs-supabase-mvp": {
      level: "L2",
      specFiles: ["PROJECT_SPEC.md"],
      guideCount: 4,
      hasAdrDir: false,
    },
    "web-l2-hono-turso-serverless": {
      level: "L2",
      specFiles: ["PROJECT_SPEC.md"],
      guideCount: 5,
      hasAdrDir: false,
    },
    "web-l3-go-nextjs-pg-vps": {
      level: "L3",
      specFiles: [
        "PROJECT_SPEC.md",
        "FEATURE_SPEC.md",
        "FRONTEND_SPEC.md",
        "BACKEND_SPEC.md",
        "DATABASE_SPEC.md",
        "SECURITY_SPEC.md",
        "OBSERVABILITY_SPEC.md",
        "OPS_SPEC.md",
      ],
      guideCount: 7,
      hasAdrDir: false,
    },
    "web-l3-fastapi-nextjs-pg": {
      level: "L3",
      specFiles: [
        "PROJECT_SPEC.md",
        "FEATURE_SPEC.md",
        "FRONTEND_SPEC.md",
        "BACKEND_SPEC.md",
        "DATABASE_SPEC.md",
        "SECURITY_SPEC.md",
        "OBSERVABILITY_SPEC.md",
        "OPS_SPEC.md",
      ],
      guideCount: 7,
      hasAdrDir: false,
    },
    "web-l4-enterprise-multi-tenant": {
      level: "L4",
      specFiles: [
        "PROJECT_SPEC.md",
        "FEATURE_SPEC.md",
        "FRONTEND_SPEC.md",
        "BACKEND_SPEC.md",
        "DATABASE_SPEC.md",
        "SECURITY_SPEC.md",
        "OBSERVABILITY_SPEC.md",
        "OPS_SPEC.md",
      ],
      guideCount: 7,
      hasAdrDir: true,
    },
  };

  for (const [presetId, expected] of Object.entries(expectedShapes)) {
    it(`compiles ${presetId} (${expected.level}) cleanly across kickoff -> init -> update`, async () => {
      const dir = createTempDir(`specforge-preset-${presetId}-`);
      const cap = captureIO();

      const kickoffCode = runKickoff({
        projectRoot: dir,
        catalogDir: REPO_ROOT,
        preset: presetId,
        lang: "en",
        io: cap.io,
      });
      expect(kickoffCode, cap.err.join("\n")).toBe(0);

      expect(existsSync(join(dir, ".playbook", "SPEC_CHECKLIST.md"))).toBe(true);
      expect(existsSync(join(dir, ".playbook", "PLAYBOOK_FORM.md"))).toBe(true);

      const actualSpecs = readdirSync(join(dir, "docs", "spec")).sort();
      expect(actualSpecs).toEqual([...expected.specFiles].sort());
      expect(existsSync(join(dir, "docs", "spec", "GIT_SPEC.md"))).toBe(false);
      expect(existsSync(join(dir, "docs", "adr"))).toBe(expected.hasAdrDir);

      const initCode = await runInit({
        projectRoot: dir,
        catalogDir: REPO_ROOT,
        config: ".playbook/PLAYBOOK_FORM.md",
        lang: "en",
        io: cap.io,
      });
      expect(initCode, cap.err.join("\n")).toBe(0);

      const manifest = readManifest(dir);
      expect(manifest).not.toBeNull();
      expect(manifest!.preset).toBe(presetId);
      expect(manifest!.disciplines.web?.level).toBe(expected.level);
      expect(manifest!.domains).toHaveLength(expected.guideCount);

      const actualGuides = readdirSync(join(dir, "docs", "guide")).sort();
      const expectedGuides = manifest!.domains.map((d) => DOMAIN_GUIDE_FILES[d]).sort();
      expect(actualGuides).toEqual(expectedGuides);

      // Verify AGENTS.md references every compiled guide and respects SPEC pairs
      const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
      for (const d of manifest!.domains) {
        expect(agents).toContain(DOMAIN_GUIDE_FILES[d]);
        if ((expected.level === "L3" || expected.level === "L4") && isSpecDomain(d)) {
          expect(agents).toContain(DOMAIN_SPEC_FILES[d]);
        }
      }
      expect(agents).not.toContain("GIT_SPEC.md");

      // Verify stacked GIT_GUIDE.md contains Core + Web delta
      const gitGuide = readFileSync(join(dir, "docs", "guide", "GIT_GUIDE.md"), "utf8");
      expect(gitGuide).toContain("git/_core");
      expect(gitGuide).toContain("git/discipline/web");

      // Verify update is idempotent
      const firstFrontend = readFileSync(join(dir, "docs", "guide", "FRONTEND_GUIDE.md"), "utf8");
      const updateCode = runUpdate({
        projectRoot: dir,
        catalogDir: REPO_ROOT,
        io: cap.io,
      });
      expect(updateCode, cap.err.join("\n")).toBe(0);
      expect(readFileSync(join(dir, "docs", "guide", "FRONTEND_GUIDE.md"), "utf8")).toBe(
        firstFrontend,
      );
    });
  }
});
