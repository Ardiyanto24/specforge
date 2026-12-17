import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  filterContentByLevel,
  filterFragmentByLevel,
  parseModuleContent,
  parseModuleFile,
} from "../src/core/parser.js";
import { CONTEXT_LEAK_PATTERNS } from "../src/core/validator.js";

const BASE_FRONTMATTER = `---
id: frontend/_core
domain: frontend
group: core
title: Frontend Core
description: Base frontend rules
order: 0
disciplines: [web]
min_level: L1
max_level: L4
---`;

describe("parseModuleContent", () => {
  it("parses frontmatter, level-gated body blocks, and level-gated checklists", () => {
    const raw = `${BASE_FRONTMATTER}
## Base Rules
Always keep semantics clean.

<!-- level: L1 -->
### L1 Static Deploy
Deploy static HTML/CSS/JS to Pages or CDN.
<!-- /level -->

<!-- level: L2+ -->
### Interactive State
Validate forms before submission.
<!-- /level -->

<!-- level: L3+ -->
### URL State
Store filter and pagination state in searchParams.
<!-- /level -->

<!-- level: L4 -->
### Strict Budgets
Enforce bundle and RUM budgets in CI.
<!-- /level -->

<!-- checklist -->
- [ ] Semantic HTML landmarks present
<!-- level: L2+ -->
- [ ] Form validation active
<!-- /level -->
<!-- level: L3..L4 -->
- [ ] URL searchParams synchronized
<!-- /level -->
<!-- level: L4 -->
- [ ] CI bundle budget verified
<!-- /level -->
`;

    const parsed = parseModuleContent(raw, "modules/web/frontend/_core.md");
    expect(parsed.frontmatter.id).toBe("frontend/_core");
    expect(parsed.fragments).toHaveLength(1);

    const fragment = parsed.fragments[0]!;
    const l1 = filterFragmentByLevel(fragment, "L1");
    expect(l1.body).toContain("## Base Rules");
    expect(l1.body).toContain("### L1 Static Deploy");
    expect(l1.body).not.toContain("### Interactive State");
    expect(l1.body).not.toContain("### URL State");
    expect(l1.body).not.toContain("### Strict Budgets");
    expect(l1.body).not.toContain("<!-- level:");
    expect(l1.body).not.toContain("<!-- /level -->");
    expect(l1.checklist).toEqual(["Semantic HTML landmarks present"]);

    const l2 = filterFragmentByLevel(fragment, "L2");
    expect(l2.body).not.toContain("### L1 Static Deploy");
    expect(l2.body).toContain("### Interactive State");
    expect(l2.body).not.toContain("### URL State");
    expect(l2.checklist).toEqual([
      "Semantic HTML landmarks present",
      "Form validation active",
    ]);

    const l3 = filterFragmentByLevel(fragment, "L3");
    expect(l3.body).toContain("### Interactive State");
    expect(l3.body).toContain("### URL State");
    expect(l3.body).not.toContain("### Strict Budgets");
    expect(l3.checklist).toEqual([
      "Semantic HTML landmarks present",
      "Form validation active",
      "URL searchParams synchronized",
    ]);

    const l4 = filterFragmentByLevel(fragment, "L4");
    expect(l4.body).toContain("### Strict Budgets");
    expect(l4.checklist).toEqual([
      "Semantic HTML landmarks present",
      "Form validation active",
      "URL searchParams synchronized",
      "CI bundle budget verified",
    ]);
  });

  it("ignores level and target comments inside backtick and tilde fenced code blocks", () => {
    const raw = `${BASE_FRONTMATTER}
## Examples

\`\`\`markdown
<!-- target: backend -->
<!-- level: L99 -->
<!-- level: L3+ -->
Example inside backtick fence
<!-- /level -->
<!-- checklist -->
\`\`\`

~~~html
<!-- level: L4 -->
Example inside tilde fence
~~~

<!-- level: L2+ -->
## Real Level 2 Block

\`\`\`\`markdown
\`\`\`
<!-- /level -->
\`\`\`
\`\`\`\`

Still inside L2+ block.
<!-- /level -->
`;

    const parsed = parseModuleContent(raw, "modules/web/frontend/example.md");
    expect(parsed.fragments).toHaveLength(1);

    const l1 = filterFragmentByLevel(parsed.fragments[0]!, "L1");
    expect(l1.body).toContain("<!-- level: L99 -->");
    expect(l1.body).toContain("Example inside tilde fence");
    expect(l1.body).not.toContain("Real Level 2 Block");

    const l2 = filterFragmentByLevel(parsed.fragments[0]!, "L2");
    expect(l2.body).toContain("Real Level 2 Block");
    expect(l2.body).toContain("Still inside L2+ block.");
    expect(l2.body).toContain("<!-- /level -->");
  });

  it("splits bridge modules across multiple <!-- target: ... --> fragments", () => {
    const raw = `---
id: bridges/access/bff
domain: bridge
group: access
title: BFF
description: Backend for Frontend proxy
order: 20
disciplines: [web]
min_level: L2
---
<!-- target: frontend -->
## BFF Route Handlers
Forward cookies server-side.

<!-- checklist -->
- [ ] Tokens never exposed to browser JS

<!-- target: backend -->
## Internal API Trust
Validate BFF origin header.

<!-- level: L3+ -->
Enforce mTLS or shared internal secret.
<!-- /level -->

<!-- checklist -->
- [ ] Internal API binds private network
<!-- level: L3+ -->
- [ ] Shared BFF secret rotated
<!-- /level -->
`;

    const parsed = parseModuleContent(raw, "modules/bridges/access/bff.md");
    expect(parsed.fragments).toHaveLength(2);
    expect(parsed.fragments[0]?.target).toBe("frontend");
    expect(parsed.fragments[1]?.target).toBe("backend");

    const beL2 = filterFragmentByLevel(parsed.fragments[1]!, "L2");
    expect(beL2.body).not.toContain("mTLS");
    expect(beL2.checklist).toEqual(["Internal API binds private network"]);

    const beL3 = filterFragmentByLevel(parsed.fragments[1]!, "L3");
    expect(beL3.body).toContain("mTLS");
    expect(beL3.checklist).toEqual([
      "Internal API binds private network",
      "Shared BFF secret rotated",
    ]);
  });

  it("rejects bridge modules without <!-- target: ... --> blocks", () => {
    const raw = `---
id: bridges/access/direct-api
domain: bridge
group: access
title: Direct API
description: Direct browser API access
order: 10
disciplines: [web]
min_level: L2
---
## Missing Target
Body without target directive.
`;
    expect(() => parseModuleContent(raw, "modules/bridges/access/direct-api.md")).toThrow(
      /must declare at least one <!-- target:/,
    );
  });

  it("throws descriptive errors with file path and line number on unclosed, mismatched, nested, or invalid level directives", () => {
    const unclosed = `${BASE_FRONTMATTER}
## Title
<!-- level: L2+ -->
Body without closing tag.
`;
    expect(() => parseModuleContent(unclosed, "test/unclosed.md")).toThrow(
      /Unclosed <!-- level: \.\.\. --> directive opened at test\/unclosed\.md:13/,
    );

    const mismatched = `${BASE_FRONTMATTER}
## Title
<!-- /level -->
`;
    expect(() => parseModuleContent(mismatched, "test/mismatched.md")).toThrow(
      /Unexpected <!-- \/level --> directive.*test\/mismatched\.md:13/,
    );

    const nested = `${BASE_FRONTMATTER}
<!-- level: L2+ -->
Outer
<!-- level: L3+ -->
Inner
<!-- /level -->
<!-- /level -->
`;
    expect(() => parseModuleContent(nested, "test/nested.md")).toThrow(
      /Nested <!-- level: \.\.\. --> directive at test\/nested\.md:14/,
    );

    const invalidLevel = `${BASE_FRONTMATTER}
<!-- level: L5+ -->
Invalid
<!-- /level -->
`;
    expect(() => parseModuleContent(invalidLevel, "test/invalid.md")).toThrow(
      /Invalid level directive at test\/invalid\.md:12/,
    );

    const reversedRange = `${BASE_FRONTMATTER}
<!-- level: L4..L2 -->
Reversed
<!-- /level -->
`;
    expect(() => parseModuleContent(reversedRange, "test/reversed.md")).toThrow(
      /Invalid level range at test\/reversed\.md:12/,
    );

    const unclosedBeforeChecklist = `${BASE_FRONTMATTER}
<!-- level: L3+ -->
Body
<!-- checklist -->
- [ ] Item
`;
    expect(() => parseModuleContent(unclosedBeforeChecklist, "test/before-check.md")).toThrow(
      /Unclosed <!-- level: \.\.\. --> directive opened at test\/before-check\.md:12 before <!-- checklist -->/,
    );

    const unclosedInChecklist = `${BASE_FRONTMATTER}
## Body
<!-- checklist -->
<!-- level: L3+ -->
- [ ] Item
`;
    expect(() => parseModuleContent(unclosedInChecklist, "test/unclosed-check.md")).toThrow(
      /Unclosed <!-- level: \.\.\. --> directive opened at test\/unclosed-check\.md:14/,
    );

    const invalidClose = `${BASE_FRONTMATTER}
<!-- level: L2+ -->
Body
<!-- /level L2 -->
`;
    expect(() => parseModuleContent(invalidClose, "test/invalid-close.md")).toThrow(
      /Invalid closing level directive at test\/invalid-close\.md:14/,
    );
  });

  it("blocks gray-matter JavaScript frontmatter execution (---js / ---javascript)", () => {
    const jsPayload = `---js
(() => { throw new Error("SHOULD_NOT_EXECUTE"); })()
---
## Body
Hello
`;
    expect(() => parseModuleContent(jsPayload, "test/malicious.md")).toThrow(
      /JavaScript frontmatter engine is disabled/,
    );

    const upperJsPayload = `---JAVASCRIPT
({ id: "pwned" })
---
## Body
Hello
`;
    expect(() => parseModuleContent(upperJsPayload, "test/malicious-upper.md")).toThrow(
      /JavaScript frontmatter engine is disabled/,
    );
  });

  it("handles L1..L2 range directives and CRLF line endings", () => {
    const raw = [
      BASE_FRONTMATTER,
      "## Base",
      "<!-- level: L1..L2 -->",
      "Lightweight mode only.",
      "<!-- /level -->",
    ].join("\r\n");

    const parsed = parseModuleContent(raw, "test/range.md");
    expect(filterFragmentByLevel(parsed.fragments[0]!, "L1").body).toContain(
      "Lightweight mode only.",
    );
    expect(filterFragmentByLevel(parsed.fragments[0]!, "L2").body).toContain(
      "Lightweight mode only.",
    );
    expect(filterFragmentByLevel(parsed.fragments[0]!, "L3").body).not.toContain(
      "Lightweight mode only.",
    );
  });

  it("normalizes blank lines outside code fences when stripping excluded level blocks", () => {
    const content = `## First


<!-- level: L3+ -->
## Hidden
Secret text
<!-- /level -->


## Second

\`\`\`ts
const a = 1;


const b = 2;
\`\`\`
`;
    const filtered = filterContentByLevel(content, "L1");
    expect(filtered).toBe(`## First

## Second

\`\`\`ts
const a = 1;


const b = 2;
\`\`\``);
  });
});

function collectMarkdownFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      results.push(full);
    }
  }
  return results.sort();
}

describe("authored catalog modules under modules/", () => {
  const modulesDir = resolve(import.meta.dirname, "../../modules");

  it("parses every authored module with valid level blocks, target routing, checklists, and zero leakage", () => {
    const files = collectMarkdownFiles(modulesDir);
    expect(files).toHaveLength(222);

    const parsedById = new Map<string, ReturnType<typeof parseModuleFile>>();
    for (const file of files) {
      const raw = readFileSync(file, "utf8");
      for (const pattern of CONTEXT_LEAK_PATTERNS) {
        expect(raw, `${file} leaked ${pattern.label}`).not.toMatch(pattern.regex);
      }

      const parsed = parseModuleFile(file);
      expect(parsedById.has(parsed.frontmatter.id), `Duplicate ID: ${parsed.frontmatter.id}`).toBe(
        false,
      );
      parsedById.set(parsed.frontmatter.id, parsed);

      expect(parsed.frontmatter.title, `Em dash in title: ${file}`).not.toContain("—");
      expect(parsed.frontmatter.description, `Em dash in description: ${file}`).not.toContain("—");

      if (parsed.frontmatter.domain === "bridge") {
        expect(parsed.fragments.length, `Bridge must have >=1 target fragment: ${file}`).toBeGreaterThanOrEqual(1);
      }

      for (const frag of parsed.fragments) {
        const atMin = filterFragmentByLevel(frag, parsed.frontmatter.min_level, file);
        const atMax = filterFragmentByLevel(frag, parsed.frontmatter.max_level, file);
        expect(atMin.body.length, `Empty body at min_level in ${file}`).toBeGreaterThan(0);
        expect(atMin.checklist.length, `Need >= 2 checklist items at min_level in ${file}`).toBeGreaterThanOrEqual(2);
        expect(atMax.checklist.length, `Need >= 2 checklist items at max_level in ${file}`).toBeGreaterThanOrEqual(2);
      }
    }

    // Verify symmetric conflicts among loaded modules
    for (const [id, mod] of parsedById.entries()) {
      for (const conflictId of mod.frontmatter.conflicts) {
        const other = parsedById.get(conflictId);
        if (other && other.frontmatter.group === mod.frontmatter.group) {
          expect(
            other.frontmatter.conflicts,
            `Asymmetric conflict in group ${mod.frontmatter.group}: ${id} -> ${conflictId}`,
          ).toContain(id);
        }
      }
    }

    // Verify exact module counts across all Web + Shared + Bridges domains (222 total)
    const frontendFiles = collectMarkdownFiles(join(modulesDir, "web/frontend"));
    const bridgeFiles = collectMarkdownFiles(join(modulesDir, "bridges"));
    const backendFiles = collectMarkdownFiles(join(modulesDir, "shared/backend"));
    const databaseFiles = collectMarkdownFiles(join(modulesDir, "shared/database"));
    const securityFiles = collectMarkdownFiles(join(modulesDir, "shared/security"));
    const observabilityFiles = collectMarkdownFiles(join(modulesDir, "shared/observability"));
    const gitFiles = collectMarkdownFiles(join(modulesDir, "shared/git"));
    const opsFiles = collectMarkdownFiles(join(modulesDir, "shared/ops"));

    expect(frontendFiles).toHaveLength(37);
    expect(bridgeFiles).toHaveLength(29);
    expect(backendFiles).toHaveLength(31);
    expect(databaseFiles).toHaveLength(59);
    expect(securityFiles).toHaveLength(21);
    expect(observabilityFiles).toHaveLength(16);
    expect(gitFiles).toHaveLength(11);
    expect(opsFiles).toHaveLength(18);

    expect(parsedById.get("backend/framework/go-echo")?.frontmatter.provides).toContain("lang:go");
    expect(parsedById.get("backend/framework/node-hono")?.frontmatter.provides).toContain("lang:node");
    expect(parsedById.get("backend/framework/python-fastapi")?.frontmatter.provides).toContain("lang:python");
    expect(parsedById.get("backend/framework/rust-axum")?.frontmatter.provides).toContain("lang:rust");

    expect(parsedById.get("database/engine/postgres-vps")?.frontmatter.provides).toEqual(
      expect.arrayContaining(["db:postgres", "db:sql"]),
    );
    expect(parsedById.get("database/engine/mongodb")?.frontmatter.provides).toContain("db:mongodb");
    expect(parsedById.get("database/cache/redis-valkey-cache")?.frontmatter.provides).toContain("cache:redis");
    expect(parsedById.get("database/isolation/rls")?.frontmatter.provides).toContain("tenant:isolation");
    expect(parsedById.get("database/tenancy/multi-tenant")?.frontmatter.requires).toContain("tenant:isolation");

    const pitrTargets = parsedById
      .get("database/backup-dr/pitr-wal-archiving")
      ?.fragments.map((f) => f.target);
    expect(pitrTargets).toEqual(["database", "observability", "ops"]);

    // Verify Phase 6 stacked web deltas and cross-domain security/ops contracts
    for (const deltaId of [
      "security/discipline/web",
      "observability/discipline/web",
      "git/discipline/web",
      "ops/discipline/web",
    ]) {
      const delta = parsedById.get(deltaId);
      expect(delta?.frontmatter.discipline_delta).toBe("web");
      expect(delta?.frontmatter.disciplines).toEqual(["web"]);
    }

    expect(parsedById.get("security/exposure/public-standard")?.frontmatter.auto_include).toEqual(
      expect.arrayContaining([
        "observability/signals/security-abuse-signals",
        "security/abuse-defense/rate-limit-standard",
      ]),
    );
    expect(parsedById.get("security/authorization/abac-tenant-isolated")?.frontmatter.provides).toContain(
      "tenant:isolation",
    );
    expect(parsedById.get("ops/topology/multi-instance-load-balanced")?.frontmatter.conflicts).toEqual(
      expect.arrayContaining(["database/engine/sqlite-local", "database/cache/in-memory-local"]),
    );
    expect(parsedById.get("ops/storage-cdn/s3-compatible-cdn")?.frontmatter.provides).toContain(
      "storage:s3-cdn",
    );
  });
});
