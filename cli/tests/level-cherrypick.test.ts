import { describe, expect, it } from "vitest";
import { loadCatalog } from "../src/core/catalog.js";
import { compileGuides } from "../src/core/compiler.js";
import { resolvePackageRoot } from "../src/core/paths.js";
import { resolveSelection } from "../src/core/resolver.js";
import type { Domain, Level } from "../src/core/schema.js";

const REPO_ROOT = resolvePackageRoot();
const catalog = loadCatalog(REPO_ROOT);

describe("leveling (L1-L4), all 9 Web cherry-picks, >= 3 guardrail, and stacked deltas", () => {
  it("unlocks expected domains and modules for all 9 official Web cherry-picks", () => {
    const cases: Array<{
      id: string;
      baseLevel: Level;
      domains: Domain[];
      selected: string[];
      expectResolved: string[];
      expectActiveDomains?: Domain[];
    }> = [
      {
        id: "baas-form-persistence",
        baseLevel: "L1",
        domains: ["frontend", "git"],
        selected: ["frontend/framework/astro", "frontend/rendering/ssg"],
        expectResolved: ["bridges/web/baas-form-persistence", "bridges/conventions/_core"],
      },
      {
        id: "payment-webhook-integrity",
        baseLevel: "L2",
        domains: ["frontend", "backend", "database", "git"],
        selected: [
          "backend/framework/node-hono",
          "database/engine/postgres-managed",
          "database/access/node-drizzle",
        ],
        expectResolved: [
          "backend/addons/payment-webhooks",
          "bridges/conventions/idempotency-key",
          "security/abuse-defense/financial-webhook-hardening",
          "security/_core",
        ],
        expectActiveDomains: ["security"],
      },
      {
        id: "security-hardening-pack",
        baseLevel: "L2",
        domains: ["frontend", "backend", "database", "git"],
        selected: ["security/authorization/rbac-granular"],
        expectResolved: ["security/_core", "security/discipline/web", "security/authorization/rbac-granular"],
        expectActiveDomains: ["security"],
      },
      {
        id: "observability-pack",
        baseLevel: "L2",
        domains: ["frontend", "backend", "database", "git"],
        selected: ["observability/telemetry/logs-and-error-tracking"],
        expectResolved: [
          "observability/_core",
          "observability/discipline/web",
          "observability/telemetry/logs-and-error-tracking",
        ],
        expectActiveDomains: ["observability"],
      },
      {
        id: "background-jobs-queue",
        baseLevel: "L2",
        domains: ["frontend", "backend", "database", "git"],
        selected: [
          "backend/framework/go-echo",
          "database/engine/postgres-vps",
          "backend/jobs/db-backed-queue",
        ],
        expectResolved: ["backend/jobs/db-backed-queue", "backend/addons/transactional-notif"],
      },
      {
        id: "multi-tenant-isolation",
        baseLevel: "L3",
        domains: ["frontend", "backend", "database", "security", "observability", "git", "ops"],
        selected: [
          "database/engine/postgres-vps",
          "database/tenancy/multi-tenant",
          "database/isolation/rls",
          "security/authorization/abac-tenant-isolated",
        ],
        expectResolved: [
          "database/tenancy/multi-tenant",
          "database/isolation/rls",
          "security/authorization/abac-tenant-isolated",
        ],
      },
      {
        id: "audit-compliance-pack",
        baseLevel: "L3",
        domains: ["frontend", "backend", "database", "security", "observability", "git", "ops"],
        selected: [
          "database/engine/postgres-vps",
          "security/audit-trail/immutable-tamper-evident",
          "security/data-protection/encrypted-vault-compliance",
        ],
        expectResolved: [
          "database/addons/audit-log-ledger",
          "database/addons/column-encryption",
          "security/audit-trail/immutable-tamper-evident",
          "security/data-protection/encrypted-vault-compliance",
        ],
      },
      {
        id: "high-availability-db",
        baseLevel: "L3",
        domains: ["frontend", "backend", "database", "security", "observability", "git", "ops"],
        selected: ["database/engine/postgres-vps", "database/replication/primary-replica"],
        expectResolved: [
          "database/replication/primary-replica",
          "database/addons/connection-pooler",
          "database/addons/zero-downtime-expand-contract",
        ],
      },
      {
        id: "multi-app-monorepo",
        baseLevel: "L3",
        domains: ["frontend", "backend", "database", "security", "observability", "git", "ops"],
        selected: [
          "frontend/framework/nextjs",
          "frontend/topology/multi-app-monorepo",
          "frontend/components/shared-design-system",
          "git/versioning/scoped",
        ],
        expectResolved: [
          "frontend/topology/multi-app-monorepo",
          "frontend/components/shared-design-system",
          "git/versioning/scoped",
        ],
      },
    ];

    for (const tc of cases) {
      const res = resolveSelection(catalog, {
        disciplines: {
          web: { level: tc.baseLevel, cherry_picks: [tc.id] },
        },
        activeDomains: tc.domains,
        selectedModuleIds: tc.selected,
      });

      expect(res.ok, `Cherry-pick ${tc.id}: ${res.errors.map((e) => e.message).join("; ")}`).toBe(
        true,
      );
      for (const expectedMod of tc.expectResolved) {
        expect(res.resolvedIds, `${tc.id} should include ${expectedMod}`).toContain(expectedMod);
      }
      for (const expectedDom of tc.expectActiveDomains ?? []) {
        expect(res.activeDomains, `${tc.id} should activate ${expectedDom}`).toContain(expectedDom);
      }
    }
  });

  it("rejects cherry-picks on disallowed base levels and triggers >= 3 soft warning without blocking", () => {
    const disallowed = resolveSelection(catalog, {
      disciplines: { web: { level: "L1", cherry_picks: ["multi-tenant-isolation"] } },
      activeDomains: ["frontend", "git"],
      selectedModuleIds: [],
    });
    expect(disallowed.ok).toBe(false);
    expect(disallowed.errors.some((e) => e.code === "invalid_cherry_pick_level")).toBe(true);

    // 2 cherry-picks from L3 on L2 -> 0 warnings
    const twoCp = resolveSelection(catalog, {
      disciplines: {
        web: {
          level: "L2",
          cherry_picks: ["security-hardening-pack", "observability-pack"],
        },
      },
      activeDomains: ["frontend", "backend", "database", "git"],
      selectedModuleIds: [],
    });
    expect(twoCp.ok).toBe(true);
    expect(twoCp.warnings).toHaveLength(0);

    // 3 cherry-picks from L3 on L2 -> 1 non-blocking warning
    const threeL2 = resolveSelection(catalog, {
      disciplines: {
        web: {
          level: "L2",
          cherry_picks: [
            "payment-webhook-integrity",
            "security-hardening-pack",
            "observability-pack",
          ],
        },
      },
      activeDomains: ["frontend", "backend", "database", "git"],
      selectedModuleIds: [],
      lang: "en",
    });
    expect(threeL2.ok).toBe(true);
    expect(threeL2.warnings).toHaveLength(1);
    expect(threeL2.warnings[0]?.code).toBe("cherry_pick_threshold");
    expect(threeL2.warnings[0]?.fromLevel).toBe("L3");
    expect(threeL2.warnings[0]?.count).toBe(3);

    // 3 cherry-picks from L4 on L3 -> 1 non-blocking warning in Indonesian
    const threeL3 = resolveSelection(catalog, {
      disciplines: {
        web: {
          level: "L3",
          cherry_picks: ["multi-tenant-isolation", "audit-compliance-pack", "high-availability-db"],
        },
      },
      activeDomains: ["frontend", "backend", "database", "security", "observability", "git", "ops"],
      selectedModuleIds: ["database/engine/postgres-vps"],
      lang: "id",
    });
    expect(threeL3.ok).toBe(true);
    expect(threeL3.warnings).toHaveLength(1);
    expect(threeL3.warnings[0]?.fromLevel).toBe("L4");
    expect(threeL3.warnings[0]?.message).toContain("L4");
  });

  it("filters <!-- level: ... --> depth blocks progressively from L1 to L4 without leaking directives", () => {
    const compileLevel = (level: Level) => {
      const res = resolveSelection(catalog, {
        disciplines: { web: { level, cherry_picks: [] } },
        activeDomains: ["frontend", "git"],
        selectedModuleIds: ["frontend/framework/nextjs", "frontend/rendering/ssg"],
      });
      expect(res.ok).toBe(true);
      const compiled = compileGuides({ resolved: res, catalogVersion: catalog.version });
      return new Map(compiled.map((g) => [g.domain, g.content]));
    };

    const l1 = compileLevel("L1");
    const l3 = compileLevel("L3");
    const l4 = compileLevel("L4");

    // Raw directive markers must never leak into compiled output
    for (const map of [l1, l3, l4]) {
      for (const content of map.values()) {
        expect(content).not.toMatch(/<!--\s*\/?level\b/);
      }
    }

    // L1 FRONTEND_GUIDE is lean and strips L3+ URL state / L4 enterprise blocks
    expect(l1.get("frontend")!.length).toBeLessThan(l3.get("frontend")!.length);
    expect(l3.get("frontend")!.length).toBeLessThan(l4.get("frontend")!.length);
    expect(l1.get("git")!.length).toBeLessThan(l3.get("git")!.length);
  });

  it("compiles stacked shared guides (Core -> Web Delta -> Option Modules -> Deduplicated Checklist)", () => {
    const res = resolveSelection(catalog, {
      disciplines: { web: { level: "L3", mode: "fullstack", cherry_picks: [] } },
      activeDomains: ["security", "observability", "git", "ops"],
      selectedModuleIds: [
        "security/exposure/public-standard",
        "observability/telemetry/metrics-and-dashboards",
        "git/branching/trunk-main",
        "ops/topology/multi-node-separated",
      ],
    });
    expect(res.ok, res.errors.map((e) => e.message).join("; ")).toBe(true);

    const compiled = compileGuides({ resolved: res, catalogVersion: catalog.version });
    const byDomain = new Map(compiled.map((g) => [g.domain, g]));

    for (const stackedDomain of ["security", "observability", "git", "ops"] as const) {
      const guide = byDomain.get(stackedDomain)!;
      expect(guide).toBeDefined();
      const coreIdx = guide.moduleIds.indexOf(`${stackedDomain}/_core`);
      const deltaIdx = guide.moduleIds.indexOf(`${stackedDomain}/discipline/web`);
      expect(coreIdx).toBeGreaterThanOrEqual(0);
      expect(deltaIdx).toBeGreaterThan(coreIdx);

      // Single merged validation checklist section at the end
      const checklistHeadings = guide.content.match(/^## \d+\. Validation Checklist$/gm) ?? [];
      expect(checklistHeadings).toHaveLength(1);
    }
  });
});
