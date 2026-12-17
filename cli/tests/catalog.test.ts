import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { loadCatalog } from "../src/core/catalog.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURE_ROOT = resolve(__dirname, "fixtures", "catalog");

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("loadCatalog", () => {
  it("loads disciplines, capabilities, presets, and modules deterministically", () => {
    const catalog = loadCatalog(FIXTURE_ROOT);

    expect(catalog.version).toBe("1.0.0");
    expect(catalog.disciplines.map((d) => d.config.id)).toEqual(["mobile", "web"]);
    expect(catalog.getDiscipline("web")?.config.name.en).toBe("Web Development");
    expect(catalog.getCapabilities("web")?.capabilities.map((c) => c.id)).toEqual([
      "baas-form-persistence",
      "payment-webhook-integrity",
      "security-hardening-pack",
      "background-jobs-queue",
    ]);
    expect(catalog.presets.map((p) => p.config.id)).toEqual(["web-l1-static"]);
    expect(catalog.getPresetsByDiscipline("web")).toHaveLength(1);
    expect(catalog.getPresetsByDiscipline("mobile")).toHaveLength(0);
    expect(catalog.getModule("frontend/_core")).toBeDefined();
    expect(catalog.getModule("bridges/conventions/_core")).toBeDefined();
  });

  it("queries capabilities by base level and locates stacked discipline deltas", () => {
    const catalog = loadCatalog(FIXTURE_ROOT);

    expect(catalog.getCapabilitiesForLevel("web", "L1").map((c) => c.id)).toEqual([
      "baas-form-persistence",
    ]);
    expect(catalog.getCapabilitiesForLevel("web", "L2").map((c) => c.id)).toEqual([
      "payment-webhook-integrity",
      "security-hardening-pack",
      "background-jobs-queue",
    ]);
    expect(catalog.getCapabilitiesForLevel("web", "L4")).toEqual([]);

    expect(catalog.getDisciplineDeltaModule("git", "web")?.frontmatter.id).toBe(
      "git/discipline/web",
    );
    expect(catalog.getDisciplineDeltaModule("git", "mobile")?.frontmatter.id).toBe(
      "git/discipline/mobile",
    );
    expect(catalog.getDisciplineDeltaModule("security", "mobile")).toBeUndefined();
  });

  it("filters modules by active disciplines and base level + cherry-picks", () => {
    const catalog = loadCatalog(FIXTURE_ROOT);

    const mobileOnly = catalog.getModulesForProfile({ mobile: { level: "L2" } });
    expect(mobileOnly.some((m) => m.frontmatter.id === "frontend/framework/nextjs")).toBe(false);
    expect(mobileOnly.some((m) => m.frontmatter.id === "git/discipline/mobile")).toBe(true);
    expect(mobileOnly.some((m) => m.frontmatter.id === "backend/_core")).toBe(true);

    const l1Visible = catalog
      .getVisibleModules({ disciplines: { web: { level: "L1" } }, domain: "frontend" })
      .map((m) => m.frontmatter.id);
    expect(l1Visible).toEqual([
      "frontend/framework/nextjs",
      "frontend/framework/react-vite",
      "frontend/rendering/ssg",
    ]);
    expect(l1Visible).not.toContain("frontend/_core");
    expect(l1Visible).not.toContain("frontend/rendering/ssr");

    const l2BackendDefault = catalog
      .getVisibleModules({ disciplines: { web: { level: "L2" } }, domain: "backend" })
      .map((m) => m.frontmatter.id);
    expect(l2BackendDefault).toEqual(["backend/framework/go-echo"]);

    const l2BackendWithCherryPick = catalog
      .getVisibleModules({
        disciplines: { web: { level: "L2", cherry_picks: ["payment-webhook-integrity"] } },
        domain: "backend",
      })
      .map((m) => m.frontmatter.id);
    expect(l2BackendWithCherryPick).toEqual([
      "backend/framework/go-echo",
      "backend/addons/payment-webhooks",
    ]);

    const l2SecurityUnlocked = catalog
      .getVisibleModules({
        disciplines: { web: { level: "L2", cherry_picks: ["security-hardening-pack"] } },
        domain: "security",
      })
      .map((m) => m.frontmatter.id);
    expect(l2SecurityUnlocked).toContain("security/exposure/public-standard");
    expect(l2SecurityUnlocked).not.toContain("security/_core");
    expect(l2SecurityUnlocked).not.toContain("security/discipline/web");
  });

  it("throws descriptive error on duplicate module IDs", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "specforge-dup-"));
    tempDirs.push(tempDir);

    const dirA = join(tempDir, "modules", "a");
    const dirB = join(tempDir, "modules", "b");
    mkdirSync(dirA, { recursive: true });
    mkdirSync(dirB, { recursive: true });

    const modContent = `---
id: git/branching/dup
domain: git
group: branching
title: Dup
description: Duplicate fixture
order: 10
disciplines: [shared]
min_level: L1
---

## Rule

Keep history clean.
`;
    writeFileSync(join(dirA, "one.md"), modContent, "utf8");
    writeFileSync(join(dirB, "two.md"), modContent, "utf8");

    expect(() => loadCatalog(tempDir)).toThrow(/Duplicate module ID "git\/branching\/dup"/);
  });

  it("throws when catalog root does not exist", () => {
    expect(() => loadCatalog(join(FIXTURE_ROOT, "does-not-exist"))).toThrow(
      /Catalog root does not exist/,
    );
  });
});
