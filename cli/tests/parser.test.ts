import { describe, expect, it } from "vitest";
import {
  filterContentByLevel,
  filterFragmentByLevel,
  parseModuleContent,
} from "../src/core/parser.js";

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
