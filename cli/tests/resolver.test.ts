import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { loadCatalog } from "../src/core/catalog.js";
import { getCompatibleOptions, resolveSelection } from "../src/core/resolver.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURE_ROOT = resolve(__dirname, "fixtures", "catalog");
const catalog = loadCatalog(FIXTURE_ROOT);

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("resolveSelection", () => {
  it("auto-includes core and stacked discipline delta for L1 and blocks L2+ modules", () => {
    const okResult = resolveSelection(catalog, {
      disciplines: { web: { level: "L1", mode: "static" } },
      activeDomains: ["frontend", "git"],
      selectedModuleIds: [
        "frontend/framework/nextjs",
        "frontend/rendering/ssg",
        "git/branching/trunk-based",
      ],
    });

    expect(okResult.ok).toBe(true);
    expect(okResult.errors).toEqual([]);
    expect(okResult.warnings).toEqual([]);
    expect(okResult.resolvedIds).toContain("frontend/_core");
    expect(okResult.resolvedIds).toContain("git/_core");
    expect(okResult.resolvedIds).toContain("git/discipline/web");
    expect(okResult.resolvedIds).not.toContain("git/discipline/mobile");
    expect(okResult.resolvedIds).not.toContain("bridges/conventions/_core");

    const blocked = resolveSelection(catalog, {
      disciplines: { web: { level: "L1" } },
      activeDomains: ["frontend", "git"],
      selectedModuleIds: ["frontend/framework/nextjs", "frontend/rendering/ssr"],
    });

    expect(blocked.ok).toBe(false);
    expect(blocked.errors.some((e) => e.code === "level_out_of_range" && e.moduleId === "frontend/rendering/ssr")).toBe(
      true,
    );
  });

  it("expands L1 cherry-pick bridge with elevated effective level and auto-includes bridge core", () => {
    const result = resolveSelection(catalog, {
      disciplines: {
        web: { level: "L1", mode: "static", cherry_picks: ["baas-form-persistence"] },
      },
      activeDomains: ["frontend", "git"],
      selectedModuleIds: ["frontend/framework/nextjs", "frontend/rendering/ssg"],
    });

    expect(result.ok).toBe(true);
    expect(result.resolvedIds).toContain("bridges/web/baas-form-persistence");
    expect(result.resolvedIds).toContain("bridges/conventions/_core");
    expect(result.effectiveLevels["bridges/web/baas-form-persistence"]).toBe("L2");
    expect(result.effectiveLevels["frontend/_core"]).toBe("L1");
  });

  it("expands L2 cherry-picks, unlocks domains, elevates levels, and emits >= 3 soft warning", () => {
    const result = resolveSelection(catalog, {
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
      activeDomains: ["frontend", "backend", "database", "git"],
      selectedModuleIds: [
        "frontend/framework/nextjs",
        "frontend/rendering/ssr",
        "backend/framework/go-echo",
        "database/engine/postgres-vps",
        "database/access/go-sqlc",
        "security/exposure/public-standard",
        "git/branching/trunk-based",
      ],
      lang: "id",
    });

    expect(result.ok).toBe(true);
    expect(result.activeDomains).toContain("security");
    expect(result.resolvedIds).toContain("security/_core");
    expect(result.resolvedIds).toContain("security/discipline/web");
    expect(result.resolvedIds).toContain("security/abuse-defense/rate-limit-standard");
    expect(result.resolvedIds).toContain("backend/addons/payment-webhooks");
    expect(result.resolvedIds).toContain("backend/jobs/db-backed-queue");
    expect(result.resolvedIds).toContain("bridges/conventions/idempotency-key");
    expect(result.resolvedIds).toContain("bridges/conventions/_core");

    expect(result.effectiveLevels["backend/addons/payment-webhooks"]).toBe("L3");
    expect(result.effectiveLevels["security/_core"]).toBe("L3");
    expect(result.effectiveLevels["frontend/_core"]).toBe("L2");

    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]?.code).toBe("cherry_pick_threshold");
    expect(result.warnings[0]?.count).toBe(3);
    expect(result.warnings[0]?.fromLevel).toBe("L3");
    expect(result.warnings[0]?.baseLevel).toBe("L2");
    expect(result.warnings[0]?.message).toContain("Base Level L3");
  });

  it("supports hybrid multi-discipline projects with stacked deltas for all active disciplines", () => {
    const result = resolveSelection(catalog, {
      disciplines: {
        web: { level: "L2" },
        mobile: { level: "L2" },
      },
      activeDomains: ["frontend", "git"],
      selectedModuleIds: ["frontend/framework/nextjs", "git/branching/trunk-based"],
    });

    expect(result.ok).toBe(true);
    expect(result.resolvedIds).toContain("git/_core");
    expect(result.resolvedIds).toContain("git/discipline/mobile");
    expect(result.resolvedIds).toContain("git/discipline/web");
  });

  it("reports missing requirements, conflicts, and invalid cherry-pick base levels", () => {
    const result = resolveSelection(catalog, {
      disciplines: {
        web: { level: "L1", cherry_picks: ["payment-webhook-integrity"] },
      },
      activeDomains: ["frontend", "git"],
      selectedModuleIds: ["frontend/framework/nextjs", "frontend/framework/react-vite"],
    });

    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.code === "invalid_cherry_pick_level")).toBe(true);
    expect(result.errors.some((e) => e.code === "conflict")).toBe(true);

    const missingReq = resolveSelection(catalog, {
      disciplines: { web: { level: "L2" } },
      activeDomains: ["frontend", "backend", "database", "git"],
      selectedModuleIds: [
        "frontend/framework/react-vite",
        "database/engine/postgres-vps",
        "database/access/go-sqlc",
        "bridges/access/bff",
      ],
    });

    expect(missingReq.ok).toBe(false);
    expect(
      missingReq.errors.some(
        (e) => e.code === "missing_requirement" && e.moduleId === "database/access/go-sqlc" && e.target === "lang:go",
      ),
    ).toBe(true);
    expect(
      missingReq.errors.some(
        (e) => e.code === "conflict" && e.message.includes("bridges/access/bff"),
      ),
    ).toBe(true);
  });

  it("detects circular auto_include chains", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "specforge-cycle-"));
    tempDirs.push(tempDir);

    mkdirSync(join(tempDir, "disciplines", "web"), { recursive: true });
    mkdirSync(join(tempDir, "modules", "shared", "git"), { recursive: true });

    writeFileSync(
      join(tempDir, "disciplines", "web", "discipline.yaml"),
      `id: web
name: { en: Web, id: Web }
description: { en: Web, id: Web }
levels:
  L1:
    title: { en: L1, id: L1 }
    summary: { en: L1, id: L1 }
    included: { en: [a], id: [a] }
    hard_boundaries: { en: [b], id: [b] }
    active_domains: [git]
    spec_files: [PROJECT_BRIEF.md]
  L2:
    title: { en: L2, id: L2 }
    summary: { en: L2, id: L2 }
    included: { en: [a], id: [a] }
    hard_boundaries: { en: [b], id: [b] }
    active_domains: [git]
    spec_files: [PROJECT_SPEC.md]
  L3:
    title: { en: L3, id: L3 }
    summary: { en: L3, id: L3 }
    included: { en: [a], id: [a] }
    hard_boundaries: { en: [b], id: [b] }
    active_domains: [git]
    spec_files: [PROJECT_SPEC.md]
  L4:
    title: { en: L4, id: L4 }
    summary: { en: L4, id: L4 }
    included: { en: [a], id: [a] }
    hard_boundaries: { en: [b], id: [b] }
    active_domains: [git]
    spec_files: [PROJECT_SPEC.md]
`,
      "utf8",
    );

    writeFileSync(
      join(tempDir, "modules", "shared", "git", "_core.md"),
      `---
id: git/_core
domain: git
group: core
title: Git Core
description: Core
order: 0
disciplines: [shared]
min_level: L1
---

## Core
Rule.
`,
      "utf8",
    );

    writeFileSync(
      join(tempDir, "modules", "shared", "git", "a.md"),
      `---
id: git/branching/a
domain: git
group: branching
title: A
description: A
order: 10
disciplines: [shared]
min_level: L1
auto_include: [git/branching/b]
---

## A
Rule A.
`,
      "utf8",
    );

    writeFileSync(
      join(tempDir, "modules", "shared", "git", "b.md"),
      `---
id: git/branching/b
domain: git
group: branching
title: B
description: B
order: 11
disciplines: [shared]
min_level: L1
auto_include: [git/branching/a]
---

## B
Rule B.
`,
      "utf8",
    );

    const cycleCatalog = loadCatalog(tempDir);
    const result = resolveSelection(cycleCatalog, {
      disciplines: { web: { level: "L1" } },
      activeDomains: ["git"],
      selectedModuleIds: ["git/branching/a"],
    });

    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.code === "auto_include_cycle")).toBe(true);
  });
});

describe("getCompatibleOptions", () => {
  it("classifies compatible and incompatible candidates with concrete reasons", () => {
    const candidates = [
      catalog.getModule("frontend/rendering/ssg")!,
      catalog.getModule("frontend/rendering/ssr")!,
      catalog.getModule("bridges/access/bff")!,
      catalog.getModule("backend/addons/payment-webhooks")!,
    ];

    const result = getCompatibleOptions(catalog, {
      disciplines: { web: { level: "L2" } },
      activeDomains: ["frontend", "backend", "git"],
      currentSelection: ["frontend/framework/react-vite"],
      candidates,
    });

    expect(result.compatible.map((m) => m.frontmatter.id)).toEqual(["frontend/rendering/ssg"]);

    const incompatibleById = new Map(
      result.incompatible.map((entry) => [entry.module.frontmatter.id, entry.reasons]),
    );
    expect(incompatibleById.get("frontend/rendering/ssr")?.some((r) => r.includes("conflicts"))).toBe(
      true,
    );
    expect(incompatibleById.get("bridges/access/bff")?.some((r) => r.includes("Next.js"))).toBe(true);
    expect(
      incompatibleById.get("backend/addons/payment-webhooks")?.some((r) => r.includes("L3..L4")),
    ).toBe(true);
  });
});
