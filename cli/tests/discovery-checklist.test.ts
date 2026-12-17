import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { loadCatalog } from "../src/core/catalog.js";
import { generateDiscoveryGuide, writeDiscoveryGuide } from "../src/core/discovery-guide.js";
import { deriveProfileDomains, generateSpecChecklist } from "../src/core/spec-checklist.js";
import type { ProfileConfig } from "../src/core/schema.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURE_ROOT = resolve(__dirname, "fixtures", "catalog");
const catalog = loadCatalog(FIXTURE_ROOT);

const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "specforge-disc-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("generateDiscoveryGuide & writeDiscoveryGuide", () => {
  it("embeds full interview-me rules, educational instructions, dynamic level tables, cherry-picks, and profile schema in English", () => {
    const output = generateDiscoveryGuide(catalog, { lang: "en" });

    expect(output).not.toContain("\r\n");
    expect(output).not.toContain("—");
    expect(output).toContain("confidence score (%)");
    expect(output).toContain("~70%");
    expect(output).toContain("1 focused question per turn");
    expect(output).toContain("want vs. should want");
    expect(output).toContain(">= 95%");
    expect(output).toContain("Escape hatch");
    expect(output).toContain("Out of Scope");
    expect(output).toContain('explicit "yes"');
    expect(output).toContain("why this decision matters");
    expect(output).toContain("Web Development (`web`)");
    expect(output).toContain("Mobile App Development (`mobile`)");
    expect(output).toContain("baas-form-persistence");
    expect(output).toContain("payment-webhook-integrity");
    expect(output).toContain("schema_version: 1");
    expect(output).toContain(".playbook/profile.yaml");
  });

  it("renders Indonesian discovery guide with localized tables, cherry-picks, and educational rules", () => {
    const output = generateDiscoveryGuide(catalog, { lang: "id" });

    expect(output).not.toContain("—");
    expect(output).toContain("skor keyakinan jujur (%)");
    expect(output).toContain("~70%");
    expect(output).toContain("1 pertanyaan fokus per giliran");
    expect(output).toContain("want vs. should want");
    expect(output).toContain(">= 95%");
    expect(output).toContain("Out of Scope");
    expect(output).toContain('konfirmasi "ya" eksplisit');
    expect(output).toContain("mengapa keputusan ini penting");
    expect(output).toContain("Pengembangan Web (`web`)");
    expect(output).toContain("Persistensi Form BaaS");
    expect(output).toContain("specforge kickoff --lang id");
  });

  it("writes .playbook/DISCOVERY_GUIDE.md non-destructively unless force is true", () => {
    const projectRoot = createTempProject();

    const created = writeDiscoveryGuide(projectRoot, catalog, { lang: "en" });
    expect(created.status).toBe("created");
    expect(readFileSync(created.path, "utf8")).toContain("# Project Discovery Guide");

    writeFileSync(created.path, "# Custom Discovery Notes\n", "utf8");

    const skipped = writeDiscoveryGuide(projectRoot, catalog, { lang: "id" });
    expect(skipped.status).toBe("skipped");
    expect(readFileSync(created.path, "utf8")).toBe("# Custom Discovery Notes\n");

    const overwritten = writeDiscoveryGuide(projectRoot, catalog, { lang: "id", force: true });
    expect(overwritten.status).toBe("overwritten");
    expect(readFileSync(overwritten.path, "utf8")).toContain("# Panduan Discovery Proyek");
  });
});

describe("generateSpecChecklist (profile-filtered & bilingual)", () => {
  it("filters out higher-level domains and modules at L1 while exposing cherry-pick unlocked bridges", () => {
    const l1Profile: ProfileConfig = {
      schema_version: 1,
      lang: "en",
      project_name: "Portfolio Site",
      summary: "Static company profile with contact form",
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

    const domains = deriveProfileDomains(catalog, l1Profile.disciplines);
    expect(domains).toEqual(["frontend", "git"]);

    const checklist = generateSpecChecklist(catalog, { profile: l1Profile, lang: "en" });

    expect(checklist).not.toContain("—");
    expect(checklist).toContain("SPEC = WHAT & WHY");
    expect(checklist).toContain("`[Decision]`");
    expect(checklist).toContain("`[Proposal]`");
    expect(checklist).toContain("`[Open]`");
    expect(checklist).toContain("why this decision matters");
    expect(checklist).toContain("PROJECT_BRIEF.md");
    expect(checklist).toContain("frontend/framework/nextjs");
    expect(checklist).toContain("frontend/rendering/ssg");
    expect(checklist).toContain("bridges/web/baas-form-persistence");

    // Higher-level modules and domains must be filtered out at L1
    expect(checklist).not.toContain("frontend/rendering/ssr");
    expect(checklist).not.toContain("backend/framework/go-echo");
    expect(checklist).not.toContain("security/exposure/public-standard");
    expect(checklist).not.toContain("bridges/access/bff");
  });

  it("surfaces >= 3 cherry-pick guardrail warning and unlocked security domain at L2 in Indonesian", () => {
    const l2Profile: ProfileConfig = {
      schema_version: 1,
      lang: "id",
      project_name: "TokoMVP",
      summary: "MVP toko daring dengan pembayaran dan antrean",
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

    const checklist = generateSpecChecklist(catalog, { profile: l2Profile, lang: "id" });

    expect(checklist).not.toContain("—");
    expect(checklist).toContain("SPEC = APA & KENAPA");
    expect(checklist).toContain("`[Putusan]`");
    expect(checklist).toContain("`[Usulan]`");
    expect(checklist).toContain("`[Terbuka]`");
    expect(checklist).toContain("mengapa keputusan ini penting");
    expect(checklist).toContain("Peringatan Guardrail Cherry-Pick");
    expect(checklist).toContain("SECURITY_SPEC.md");
    expect(checklist).toContain("backend/addons/payment-webhooks");
    expect(checklist).toContain("backend/jobs/db-backed-queue");
    expect(checklist).toContain("bridges/conventions/idempotency-key");
  });

  it("includes L4 ADR guidance and all active L3/L4 modules", () => {
    const l4Profile: ProfileConfig = {
      schema_version: 1,
      lang: "en",
      project_name: "Enterprise Core",
      summary: "Regulated enterprise platform",
      disciplines: {
        web: {
          level: "L4",
          mode: "fullstack",
          exposure: "public-standard",
          cherry_picks: [],
        },
      },
      out_dir: "docs/guide",
      spec_dir: "docs/spec",
    };

    const checklist = generateSpecChecklist(catalog, { profile: l4Profile, lang: "en" });
    expect(checklist).toContain("docs/adr/");
    expect(checklist).toContain("FEATURE_SPEC.md");
    expect(checklist).toContain("OPS_SPEC.md");
    expect(checklist).toContain("bridges/access/bff");
    expect(checklist).toContain("security/exposure/public-standard");
  });

  it("keeps security and observability active for Web L3 in baas mode while omitting backend", () => {
    const repoCatalog = loadCatalog(resolve(__dirname, "..", ".."));
    const l3BaasDomains = deriveProfileDomains(repoCatalog, {
      web: { level: "L3", mode: "baas", cherry_picks: [] },
    });
    expect(l3BaasDomains).toEqual([
      "frontend",
      "database",
      "security",
      "observability",
      "git",
      "ops",
    ]);
  });
});
