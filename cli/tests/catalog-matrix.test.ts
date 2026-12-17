import { describe, expect, it } from "vitest";
import { loadCatalog } from "../src/core/catalog.js";
import { compileGuides } from "../src/core/compiler.js";
import { resolvePackageRoot } from "../src/core/paths.js";
import { resolveSelection } from "../src/core/resolver.js";
import { validateCatalog } from "../src/core/validator.js";

const REPO_ROOT = resolvePackageRoot();
const catalog = loadCatalog(REPO_ROOT);

const L4_WEB = { web: { level: "L4" as const, mode: "fullstack", cherry_picks: [] } };
const L3_WEB = { web: { level: "L3" as const, mode: "fullstack", cherry_picks: [] } };

describe("222-module catalog integrity and §2.C compatibility matrix", () => {
  it("validates the complete catalog with 0 errors and exact blueprint counts", () => {
    const report = validateCatalog(catalog);
    expect(report.ok, report.errors.map((e) => e.message).join("\n")).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.moduleCount).toBe(222);
    expect(report.disciplineCount).toBe(1);
    expect(report.presetCount).toBe(6);
    expect(catalog.getCapabilities("web")?.capabilities).toHaveLength(9);
  });

  it("enforces backend language <-> data access <-> migration compatibility across Go, Node, Python, and Rust", () => {
    const validCombos: Array<{ label: string; modules: string[] }> = [
      {
        label: "Go + sqlc + goose",
        modules: [
          "backend/framework/go-echo",
          "database/engine/postgres-vps",
          "database/access/go-sqlc",
          "database/migration/goose",
        ],
      },
      {
        label: "Go + gorm + golang-migrate",
        modules: [
          "backend/framework/go-gin",
          "database/engine/postgres-vps",
          "database/access/go-gorm",
          "database/migration/golang-migrate",
        ],
      },
      {
        label: "Node + prisma + prisma-migrate",
        modules: [
          "backend/framework/node-nestjs",
          "database/engine/postgres-managed",
          "database/access/node-prisma",
          "database/migration/prisma-migrate",
        ],
      },
      {
        label: "Node + drizzle + drizzle-kit",
        modules: [
          "backend/framework/node-hono",
          "database/engine/turso-libsql",
          "database/access/node-drizzle",
          "database/migration/drizzle-kit",
        ],
      },
      {
        label: "Node + typeorm + typeorm-migration",
        modules: [
          "backend/framework/node-nestjs",
          "database/engine/postgres-managed",
          "database/access/node-typeorm",
          "database/migration/typeorm-migration",
        ],
      },
      {
        label: "Node + kysely + dbmate",
        modules: [
          "backend/framework/node-hono",
          "database/engine/postgres-managed",
          "database/access/node-kysely-raw",
          "database/migration/dbmate",
        ],
      },
      {
        label: "Python FastAPI + sqlalchemy-async + alembic",
        modules: [
          "backend/framework/python-fastapi",
          "database/engine/postgres-managed",
          "database/access/python-sqlalchemy-async",
          "database/migration/alembic",
        ],
      },
      {
        label: "Rust Axum + sqlx + sqlx-migrate",
        modules: [
          "backend/framework/rust-axum",
          "database/engine/postgres-vps",
          "database/access/rust-sqlx",
          "database/migration/sqlx-migrate",
        ],
      },
      {
        label: "Rust Axum + sea-orm + atlas",
        modules: [
          "backend/framework/rust-axum",
          "database/engine/postgres-vps",
          "database/access/rust-sea-orm",
          "database/migration/atlas",
        ],
      },
    ];

    for (const combo of validCombos) {
      const res = resolveSelection(catalog, {
        disciplines: L3_WEB,
        activeDomains: ["backend", "database"],
        selectedModuleIds: combo.modules,
      });
      expect(res.ok, `${combo.label}: ${res.errors.map((e) => e.message).join("; ")}`).toBe(true);
    }

    const invalidCombos: Array<{ label: string; modules: string[] }> = [
      {
        label: "Go + node-prisma",
        modules: [
          "backend/framework/go-echo",
          "database/engine/postgres-vps",
          "database/access/node-prisma",
        ],
      },
      {
        label: "Node + go-sqlc",
        modules: [
          "backend/framework/node-hono",
          "database/engine/postgres-vps",
          "database/access/go-sqlc",
        ],
      },
      {
        label: "Python + rust-sqlx",
        modules: [
          "backend/framework/python-fastapi",
          "database/engine/postgres-vps",
          "database/access/rust-sqlx",
        ],
      },
      {
        label: "Rust + alembic",
        modules: [
          "backend/framework/rust-axum",
          "database/engine/postgres-vps",
          "database/access/rust-sqlx",
          "database/migration/alembic",
        ],
      },
      {
        label: "Node drizzle + prisma-migrate",
        modules: [
          "backend/framework/node-hono",
          "database/engine/postgres-vps",
          "database/access/node-drizzle",
          "database/migration/prisma-migrate",
        ],
      },
      {
        label: "Rust sea-orm + sqlx-migrate",
        modules: [
          "backend/framework/rust-axum",
          "database/engine/postgres-vps",
          "database/access/rust-sea-orm",
          "database/migration/sqlx-migrate",
        ],
      },
    ];

    for (const combo of invalidCombos) {
      const res = resolveSelection(catalog, {
        disciplines: L3_WEB,
        activeDomains: ["backend", "database"],
        selectedModuleIds: combo.modules,
      });
      expect(res.ok, `Expected failure for ${combo.label}`).toBe(false);
    }
  });

  it("enforces frontend framework <-> rendering <-> BFF/RSC compatibility rules", () => {
    for (const spaFramework of ["frontend/framework/react-vite", "frontend/framework/native-web"]) {
      for (const okRender of ["frontend/rendering/csr", "frontend/rendering/ssg"]) {
        const res = resolveSelection(catalog, {
          disciplines: L3_WEB,
          activeDomains: ["frontend"],
          selectedModuleIds: [spaFramework, okRender],
        });
        expect(res.ok, `${spaFramework} + ${okRender}`).toBe(true);
      }

      for (const badMod of [
        "frontend/rendering/ssr",
        "frontend/rendering/isr",
        "frontend/rendering/hybrid-per-route",
        "bridges/access/bff",
        "frontend/state/rsc-server-fetch",
      ]) {
        const res = resolveSelection(catalog, {
          disciplines: L3_WEB,
          activeDomains: ["frontend", "backend"],
          selectedModuleIds: [spaFramework, badMod],
        });
        expect(res.ok, `Expected ${spaFramework} + ${badMod} to fail`).toBe(false);
      }
    }

    // Astro supports ssg/ssr/isr/hybrid-per-route but conflicts with rsc-server-fetch
    for (const render of [
      "frontend/rendering/ssg",
      "frontend/rendering/ssr",
      "frontend/rendering/isr",
      "frontend/rendering/hybrid-per-route",
    ]) {
      const res = resolveSelection(catalog, {
        disciplines: L3_WEB,
        activeDomains: ["frontend"],
        selectedModuleIds: ["frontend/framework/astro", render],
      });
      expect(res.ok, `astro + ${render}`).toBe(true);
    }

    const astroRsc = resolveSelection(catalog, {
      disciplines: L3_WEB,
      activeDomains: ["frontend"],
      selectedModuleIds: ["frontend/framework/astro", "frontend/state/rsc-server-fetch"],
    });
    expect(astroRsc.ok).toBe(false);

    // Next.js supports hybrid-per-route + bff + rsc-server-fetch
    const nextOk = resolveSelection(catalog, {
      disciplines: L3_WEB,
      activeDomains: ["frontend", "backend"],
      selectedModuleIds: [
        "frontend/framework/nextjs",
        "frontend/rendering/hybrid-per-route",
        "bridges/access/bff",
        "frontend/state/rsc-server-fetch",
      ],
    });
    expect(nextOk.ok, nextOk.errors.map((e) => e.message).join("; ")).toBe(true);
  });

  it("enforces database engine <-> feature, replication, and tenant isolation rules", () => {
    const sqliteBlocked = [
      "database/schema/multi-schema",
      "database/isolation/multi-role",
      "database/isolation/rls",
      "database/addons/pgvector",
      "backend/jobs/db-backed-queue",
      "database/replication/primary-replica",
      "database/replication/multi-primary",
      "database/addons/connection-pooler",
    ];

    for (const engine of ["database/engine/sqlite-local", "database/engine/turso-libsql"]) {
      for (const blocked of sqliteBlocked) {
        const res = resolveSelection(catalog, {
          disciplines: L4_WEB,
          activeDomains: ["backend", "database"],
          selectedModuleIds: [engine, blocked],
        });
        expect(res.ok, `Expected ${engine} + ${blocked} to fail`).toBe(false);
      }
    }

    const mongoBlocked = [
      "database/access/go-sqlc",
      "database/migration/goose",
      "database/migration/alembic",
      "database/access/rust-sqlx",
      "database/isolation/rls",
      "database/addons/pgvector",
      "database/schema/multi-schema",
    ];
    for (const blocked of mongoBlocked) {
      const res = resolveSelection(catalog, {
        disciplines: L4_WEB,
        activeDomains: ["backend", "database"],
        selectedModuleIds: [
          "backend/framework/go-echo",
          "database/engine/mongodb",
          blocked,
        ],
      });
      expect(res.ok, `Expected mongodb + ${blocked} to fail`).toBe(false);
    }

    // pgvector and db-backed-queue require db:postgres
    for (const pgOnly of ["database/addons/pgvector", "backend/jobs/db-backed-queue"]) {
      const mysqlFail = resolveSelection(catalog, {
        disciplines: L3_WEB,
        activeDomains: ["backend", "database"],
        selectedModuleIds: ["database/engine/mysql-mariadb", pgOnly],
      });
      expect(mysqlFail.ok, `Expected mysql + ${pgOnly} to fail`).toBe(false);

      const pgOk = resolveSelection(catalog, {
        disciplines: L3_WEB,
        activeDomains: ["backend", "database"],
        selectedModuleIds: ["database/engine/postgres-vps", pgOnly],
      });
      expect(pgOk.ok, `Expected postgres + ${pgOnly} to pass`).toBe(true);
    }

    // multi-tenant requires tenant:isolation
    const mtFail = resolveSelection(catalog, {
      disciplines: L4_WEB,
      activeDomains: ["database", "security"],
      selectedModuleIds: ["database/engine/postgres-vps", "database/tenancy/multi-tenant"],
    });
    expect(mtFail.ok).toBe(false);
    expect(mtFail.errors.some((e) => e.code === "missing_requirement" && e.target === "tenant:isolation")).toBe(
      true,
    );

    for (const iso of [
      "database/isolation/rls",
      "database/isolation/multi-role",
      "security/authorization/abac-tenant-isolated",
    ]) {
      const mtOk = resolveSelection(catalog, {
        disciplines: L4_WEB,
        activeDomains: ["database", "security"],
        selectedModuleIds: ["database/engine/postgres-vps", "database/tenancy/multi-tenant", iso],
      });
      expect(mtOk.ok, `Expected multi-tenant + ${iso} to pass`).toBe(true);
    }
  });

  it("enforces infra, security auto_include, and PITR WAL cross-domain sync rules", () => {
    // serverless-functions conflicts with single-node-colocated, in-memory-local, db-backed-queue
    for (const bad of [
      "ops/topology/single-node-colocated",
      "database/cache/in-memory-local",
      "backend/jobs/db-backed-queue",
    ]) {
      const res = resolveSelection(catalog, {
        disciplines: L3_WEB,
        activeDomains: ["backend", "database", "ops"],
        selectedModuleIds: [
          "backend/topology/serverless-functions",
          "database/engine/postgres-managed",
          bad,
        ],
      });
      expect(res.ok, `Expected serverless + ${bad} to fail`).toBe(false);
    }

    // multi-instance-load-balanced conflicts with sqlite-local and in-memory-local
    for (const bad of ["database/engine/sqlite-local", "database/cache/in-memory-local"]) {
      const res = resolveSelection(catalog, {
        disciplines: L3_WEB,
        activeDomains: ["database", "ops"],
        selectedModuleIds: ["ops/topology/multi-instance-load-balanced", bad],
      });
      expect(res.ok, `Expected multi-instance-load-balanced + ${bad} to fail`).toBe(false);
    }

    // microservices conflicts with single-node-colocated
    const msFail = resolveSelection(catalog, {
      disciplines: L4_WEB,
      activeDomains: ["backend", "ops"],
      selectedModuleIds: [
        "backend/topology/microservices",
        "ops/topology/single-node-colocated",
      ],
    });
    expect(msFail.ok).toBe(false);

    // security/exposure/public-standard auto_includes security-abuse-signals + rate-limit-standard
    const pubSec = resolveSelection(catalog, {
      disciplines: L3_WEB,
      activeDomains: ["security", "observability"],
      selectedModuleIds: ["security/exposure/public-standard"],
    });
    expect(pubSec.ok).toBe(true);
    expect(pubSec.autoIncluded).toContain("observability/signals/security-abuse-signals");
    expect(pubSec.autoIncluded).toContain("security/abuse-defense/rate-limit-standard");

    // pitr-wal-archiving routes fragments to database, observability, and ops guides
    const pitrRes = resolveSelection(catalog, {
      disciplines: L3_WEB,
      activeDomains: ["database", "observability", "ops"],
      selectedModuleIds: [
        "database/engine/postgres-vps",
        "database/backup-dr/pitr-wal-archiving",
      ],
    });
    expect(pitrRes.ok).toBe(true);
    const compiled = compileGuides({ resolved: pitrRes, catalogVersion: catalog.version });
    const byDomain = new Map(compiled.map((g) => [g.domain, g.content]));
    expect(byDomain.get("database")).toContain("Continuous PITR & WAL Archiving");
    expect(byDomain.get("observability")).toContain("WAL Archiving Failure & Backup Health Alerts");
    expect(byDomain.get("ops")).toContain("Encrypted Off-Site WAL Storage & Access Isolation");
  });
});
