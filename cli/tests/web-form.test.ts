import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runForm } from "../src/commands/form.js";
import { loadCatalog } from "../src/core/catalog.js";
import { resolvePackageRoot } from "../src/core/paths.js";
import {
  buildWebFormPayload,
  generateWebFormHtml,
  safeJsonForScriptTag,
  type WebFormCatalogPayload,
} from "../src/core/web-form.js";

const REPO_ROOT = resolvePackageRoot();
const catalog = loadCatalog(REPO_ROOT);

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

class MockElement {
  tagName: string;
  id = "";
  className = "";
  type = "";
  name = "";
  value = "";
  href = "";
  placeholder = "";
  checked = false;
  disabled = false;
  selected = false;
  textContent = "";
  children: MockElement[] = [];
  attrs = new Map<string, string>();
  listeners = new Map<string, Array<(ev: unknown) => void>>();
  classList: {
    add: (...names: string[]) => void;
    remove: (...names: string[]) => void;
    contains: (name: string) => boolean;
  };
  private _innerHTML = "";

  constructor(tagName: string) {
    this.tagName = tagName.toUpperCase();
    this.classList = {
      add: (...names: string[]) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        for (const n of names) set.add(n);
        this.className = Array.from(set).join(" ");
      },
      remove: (...names: string[]) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        for (const n of names) set.delete(n);
        this.className = Array.from(set).join(" ");
      },
      contains: (name: string) => this.className.split(/\s+/).includes(name),
    };
  }

  get lang(): string {
    return this.attrs.get("lang") ?? "";
  }

  set lang(val: string) {
    this.attrs.set("lang", val);
  }

  get innerHTML(): string {
    return this._innerHTML;
  }

  set innerHTML(val: string) {
    this._innerHTML = val;
    if (val === "") {
      this.children = [];
      this.textContent = "";
    }
  }

  setAttribute(name: string, val: string): void {
    this.attrs.set(name, val);
    if (name === "id") this.id = val;
  }

  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }

  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }

  remove(): void {}

  addEventListener(event: string, fn: (ev: unknown) => void): void {
    const arr = this.listeners.get(event) ?? [];
    arr.push(fn);
    this.listeners.set(event, arr);
  }

  dispatch(event: string): void {
    for (const fn of this.listeners.get(event) ?? []) {
      fn({ target: this });
    }
  }

  findAll(predicate: (el: MockElement) => boolean): MockElement[] {
    const hits: MockElement[] = [];
    const walk = (node: MockElement): void => {
      if (predicate(node)) hits.push(node);
      for (const child of node.children) walk(child);
    };
    walk(this);
    return hits;
  }
}

function mountWebFormInMockDom(html: string): {
  byId: Map<string, MockElement>;
  documentElement: MockElement;
  copied: string[];
  downloads: Array<{ filename: string; content: string }>;
} {
  const jsonMatch = /<script id="catalog-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
    html,
  );
  if (!jsonMatch?.[1]) {
    throw new Error("Missing catalog-data script tag");
  }
  const scriptMatch = /<\/script>\s*<script>([\s\S]*?)<\/script>\s*<\/body>/.exec(html);
  if (!scriptMatch?.[1]) {
    throw new Error("Missing inline script block");
  }

  const byId = new Map<string, MockElement>();
  const register = (id: string, tag = "div", init?: Partial<MockElement>): MockElement => {
    const node = new MockElement(tag);
    node.id = id;
    if (init) Object.assign(node, init);
    byId.set(id, node);
    return node;
  };

  register("catalog-data", "script", { textContent: jsonMatch[1] });
  register("skipLink", "a");
  register("brandTitle", "h1");
  register("brandSub", "p");
  register("langEnBtn", "button");
  register("langIdBtn", "button");
  register("themeToggle", "button");
  register("resetBtn", "button");
  register("sectionNav", "div");
  register("h-presets", "h2");
  register("sub-presets", "p");
  register("presetGrid", "div");
  register("h-profile", "h2");
  register("sub-profile", "p");
  register("lbl-discipline", "label");
  register("disciplineSelect", "select");
  register("lbl-projectName", "label");
  register("projectNameInput", "input", { value: "My Web App" });
  register("lbl-projectSummary", "label");
  register("projectSummaryInput", "input", { value: "" });
  register("levelGrid", "div");
  register("levelSummaryBox", "div");
  register("lbl-mode", "label");
  register("modeSelect", "select");
  register("exposureField", "div");
  register("lbl-exposure", "label");
  register("exposureSelect", "select");
  register("lbl-outDir", "label");
  register("outDirInput", "input", { value: "docs/guide" });
  register("lbl-specDir", "label");
  register("specDirInput", "input", { value: "docs/spec" });
  register("h-cherry", "h2");
  register("sub-cherry", "p");
  register("cherryWarningBanner", "div");
  register("cherryGrid", "div");
  register("h-domains", "h2");
  register("sub-domains", "p");
  register("lbl-search", "label");
  register("searchInput", "input", { value: "" });
  register("domainChecks", "div");
  register("sectionsContainer", "div");
  register("h-summary", "h2");
  register("statusBox", "div");
  register("sidebarWarning", "div");
  register("h-specFiles", "h3");
  register("specFilesList", "ul");
  register("h-guideFiles", "h3");
  register("guideFilesList", "ul");
  register("h-cliPreview", "h3");
  register("cliPreview", "pre");
  register("downloadProfileBtn", "button");
  register("downloadFormBtn", "button");
  register("copyProfileBtn", "button");
  register("copyCliBtn", "button");
  register("actionFeedback", "div");
  register("footerMeta", "span");

  const documentElement = new MockElement("html");
  documentElement.setAttribute("data-theme", "light");
  documentElement.setAttribute("lang", "en");

  const copied: string[] = [];
  const downloads: Array<{ filename: string; content: string }> = [];
  let lastBlobContent = "";

  const mockDocument = {
    documentElement,
    body: new MockElement("body"),
    getElementById: (id: string) => byId.get(id) ?? null,
    createElement: (tag: string) => {
      const node = new MockElement(tag);
      if (tag.toLowerCase() === "a") {
        (node as unknown as { click: () => void }).click = () => {
          downloads.push({
            filename: (node as unknown as { download?: string }).download ?? "",
            content: lastBlobContent,
          });
        };
      }
      return node;
    },
  };

  class MockBlob {
    constructor(parts: string[]) {
      lastBlobContent = parts.join("");
    }
  }

  const mockNavigator = {
    clipboard: {
      writeText: async (text: string) => {
        copied.push(text);
      },
    },
  };

  const mockURL = {
    createObjectURL: () => "blob:mock",
    revokeObjectURL: () => {},
  };

  const runner = new Function("document", "navigator", "Blob", "URL", scriptMatch[1]);
  runner(mockDocument, mockNavigator, MockBlob, mockURL);

  return { byId, documentElement, copied, downloads };
}

describe("web-form generator", () => {
  it("escapes HTML-significant characters cleanly in safeJsonForScriptTag", () => {
    const encoded = safeJsonForScriptTag({ text: "</script><img src=x>&\u2028\u2029" });
    expect(encoded).not.toContain("</script>");
    expect(encoded).not.toContain("<");
    expect(encoded).not.toContain(">");
    expect(encoded).not.toContain("&");
    expect(JSON.parse(encoded)).toEqual({ text: "</script><img src=x>&\u2028\u2029" });
  });

  it("embeds the complete 222-module catalog, 9 cherry-picks, and 6 presets in LF self-contained HTML", () => {
    const html = generateWebFormHtml(catalog);

    expect(html).not.toContain("\r\n");
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain('<html lang="en" data-theme="light">');
    expect(html).toContain("<header");
    expect(html).toContain("<nav");
    expect(html).toContain('<main class="workspace" id="main-content">');
    expect(html).toContain("<aside");
    expect(html).toContain("<footer");
    expect(html).toContain(":focus-visible");
    expect(html).toContain("prefers-reduced-motion");
    expect(html).not.toContain("\u2014"); // no em dash (antislop R-02)
    expect(html).not.toMatch(/<script[^>]+src=/i);
    expect(html).not.toMatch(/<link[^>]+rel="stylesheet"/i);

    const payload = buildWebFormPayload(catalog);
    expect(payload.allModules.length).toBe(222);
    expect(payload.disciplines.map((d) => d.id)).toEqual(["web"]);
    expect(payload.disciplines[0]?.capabilities.length).toBe(9);
    expect(payload.presets.length).toBe(6);

    const match = /<script id="catalog-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
      html,
    );
    expect(match?.[1]).toBeTruthy();
    const parsed = JSON.parse(match![1]!) as WebFormCatalogPayload;
    expect(parsed.allModules.length).toBe(222);
    expect(parsed.presets.map((p) => p.id)).toContain("web-l3-go-nextjs-pg-vps");

    const diskPath = join(REPO_ROOT, "docs", "index.html");
    expect(existsSync(diskPath)).toBe(true);
    expect(readFileSync(diskPath, "utf8")).toBe(html);
  });

  it("executes interactive level filtering, >= 3 cherry-pick warning, preset loading, compatibility checks, and EN/ID switching", async () => {
    const html = generateWebFormHtml(catalog);
    const { byId, documentElement, copied, downloads } = mountWebFormInMockDom(html);

    // Starts at L2 in EN
    expect(documentElement.getAttribute("lang")).toBe("en");
    expect(byId.get("presetGrid")!.children.length).toBe(6);
    expect(byId.get("cherryWarningBanner")!.classList.contains("hidden")).toBe(true);

    // Toggle 3 L3 cherry-picks at L2 -> triggers soft warning banner without blocking export
    const l2CherryInputs = byId
      .get("cherryGrid")!
      .findAll((n) => n.tagName === "INPUT" && n.type === "checkbox");
    expect(l2CherryInputs.length).toBe(4);

    for (let i = 0; i < 3; i += 1) {
      const inputs = byId
        .get("cherryGrid")!
        .findAll((n) => n.tagName === "INPUT" && n.type === "checkbox");
      inputs[i]!.checked = true;
      inputs[i]!.dispatch("change");
    }
    expect(byId.get("cherryWarningBanner")!.classList.contains("hidden")).toBe(false);
    expect(byId.get("sidebarWarning")!.classList.contains("hidden")).toBe(false);
    expect(byId.get("cherryWarningBanner")!.findAll((n) => n.tagName === "SPAN")[0]?.textContent).toContain(
      "3 cherry-picks",
    );

    // Switch language to ID -> UI copy and CLI command update with --lang id
    byId.get("langIdBtn")!.dispatch("click");
    expect(documentElement.getAttribute("lang")).toBe("id");
    expect(byId.get("brandTitle")!.textContent).toBe("Konfigurator specforge");
    expect(byId.get("cliPreview")!.textContent).toContain("--lang id");

    // Load L4 preset -> verifies docs/adr/ preview & valid status
    const presetButtons = byId.get("presetGrid")!.children;
    const l4Btn = presetButtons.find((btn) =>
      btn.findAll((n) => n.className === "preset-id")[0]?.textContent === "web-l4-enterprise-multi-tenant",
    );
    expect(l4Btn).toBeDefined();
    l4Btn!.dispatch("click");

    expect(byId.get("statusBox")!.classList.contains("is-valid")).toBe(true);
    expect(
      byId
        .get("specFilesList")!
        .children.some((li) => li.textContent.includes("docs/adr/")),
    ).toBe(true);
    expect(byId.get("cliPreview")!.textContent).toContain(
      "--preset web-l4-enterprise-multi-tenant",
    );

    // Export profile.yaml, PLAYBOOK_FORM.md, and copy CLI
    byId.get("downloadProfileBtn")!.dispatch("click");
    byId.get("downloadFormBtn")!.dispatch("click");
    byId.get("copyProfileBtn")!.dispatch("click");
    byId.get("copyCliBtn")!.dispatch("click");

    expect(downloads.map((d) => d.filename)).toEqual(["profile.yaml", "PLAYBOOK_FORM.md"]);
    expect(downloads[0]!.content).toContain("schema_version: 1");
    expect(downloads[0]!.content).toContain("level: L4");
    expect(downloads[1]!.content).toContain("<!-- specforge-form:md");
    expect(copied.length).toBe(2);
    expect(copied[1]).toContain("pnpm dlx github:Ardiyanto24/specforge init --preset web-l4-enterprise-multi-tenant");

    // Toggle dark theme works cleanly
    byId.get("themeToggle")!.dispatch("click");
    expect(documentElement.getAttribute("data-theme")).toBe("dark");
    expect(byId.get("themeToggle")!.getAttribute("aria-pressed")).toBe("true");
  });

  it("prunes unlocked domains cleanly when unchecking cherry-picks and retains L3 security/observability in baas mode", () => {
    const html = generateWebFormHtml(catalog);
    const { byId } = mountWebFormInMockDom(html);

    // At L2, toggle security-hardening-pack ON then OFF -> security domain must not linger
    const secInputOn = byId
      .get("cherryGrid")!
      .findAll((n) => n.tagName === "INPUT" && n.id === "cp-security-hardening-pack")[0];
    expect(secInputOn).toBeDefined();
    secInputOn!.checked = true;
    secInputOn!.dispatch("change");
    expect(byId.get("cliPreview")!.textContent).toContain("security");

    const secInputOff = byId
      .get("cherryGrid")!
      .findAll((n) => n.tagName === "INPUT" && n.id === "cp-security-hardening-pack")[0];
    secInputOff!.checked = false;
    secInputOff!.dispatch("change");
    expect(byId.get("cliPreview")!.textContent).not.toContain("security");
    expect(
      byId.get("guideFilesList")!.children.some((li) => li.textContent.includes("SECURITY_GUIDE.md")),
    ).toBe(false);

    // Switch to L3 and mode=baas -> security and observability must remain active, backend omitted
    const l3Btn = byId
      .get("levelGrid")!
      .children.find((btn) => btn.findAll((n) => n.className === "level-tag")[0]?.textContent === "L3");
    expect(l3Btn).toBeDefined();
    l3Btn!.dispatch("click");

    const modeSelect = byId.get("modeSelect")!;
    modeSelect.value = "baas";
    modeSelect.dispatch("change");

    const guideItems = byId.get("guideFilesList")!.children.map((li) => li.textContent);
    expect(guideItems).toContain("docs/guide/SECURITY_GUIDE.md");
    expect(guideItems).toContain("docs/guide/OBSERVABILITY_GUIDE.md");
    expect(guideItems).not.toContain("docs/guide/BACKEND_GUIDE.md");
  });

  it("supports specforge form --format web via CLI command", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "specforge-web-form-cmd-"));
    tempDirs.push(tempDir);

    const outLines: string[] = [];
    const errLines: string[] = [];
    const code = runForm({
      format: "web",
      lang: "id",
      out: "custom-configurator.html",
      projectRoot: tempDir,
      catalogDir: REPO_ROOT,
      io: {
        stdout: (t) => outLines.push(t),
        stderr: (t) => errLines.push(t),
      },
    });

    expect(code).toBe(0);
    expect(errLines).toEqual([]);
    const generated = readFileSync(join(tempDir, "custom-configurator.html"), "utf8");
    expect(generated).toContain('<html lang="id" data-theme="light">');
    expect(generated).toContain("specforge");
  });
});
