import { isInternalModule, type Catalog } from "./catalog.js";
import {
  CAPABILITY_LABELS,
  DOMAIN_META,
  DOMAIN_SECTION_ORDER,
  GROUP_META,
  sortGroupNames,
} from "./groups.js";
import { DEFAULT_LANG, type Lang, type LocalizedText } from "./i18n.js";
import {
  DOMAINS,
  DOMAIN_GUIDE_FILES,
  DOMAIN_SPEC_FILES,
  LEVELS,
  SPEC_DOMAINS,
  type CapabilityBundle,
  type DisciplineConfig,
  type Domain,
  type Level,
  type ModuleDomain,
  type SpecDomain,
} from "./schema.js";

export interface EmbeddedWebModule {
  id: string;
  domain: ModuleDomain;
  group: string;
  title: string;
  description: string;
  order: number;
  disciplines: string[];
  min_level: Level;
  max_level: Level;
  provides: string[];
  requires: string[];
  conflicts: string[];
  auto_include: string[];
}

export interface EmbeddedWebGroup {
  key: string;
  domain: ModuleDomain;
  group: string;
  title: LocalizedText;
  description: LocalizedText;
  multiple: boolean;
  modules: EmbeddedWebModule[];
}

export interface EmbeddedWebSection {
  index: string;
  domain: ModuleDomain;
  label: LocalizedText;
  hint: LocalizedText;
  description: LocalizedText;
  guideFile: string | null;
  specFile: string | null;
  groups: EmbeddedWebGroup[];
}

export interface EmbeddedWebDiscipline {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  modes: DisciplineConfig["modes"];
  exposures: DisciplineConfig["exposures"];
  levels: DisciplineConfig["levels"];
  warningThreshold: number;
  capabilities: CapabilityBundle[];
}

export interface EmbeddedWebPreset {
  id: string;
  discipline: string;
  level: Level;
  mode?: string;
  exposure?: string;
  cherry_picks: string[];
  title: LocalizedText;
  description: LocalizedText;
  domains: Domain[];
  modules: string[];
}

export interface WebFormCatalogPayload {
  version: string;
  defaultLang: Lang;
  repoUrl: string;
  cliPrefix: string;
  levels: readonly Level[];
  domains: readonly Domain[];
  specDomains: readonly SpecDomain[];
  domainGuideFiles: Record<Domain, string>;
  domainSpecFiles: Record<SpecDomain, string>;
  domainMeta: typeof DOMAIN_META;
  capabilityLabels: typeof CAPABILITY_LABELS;
  disciplines: EmbeddedWebDiscipline[];
  presets: EmbeddedWebPreset[];
  sections: EmbeddedWebSection[];
  allModules: EmbeddedWebModule[];
}

export interface WebFormOptions {
  defaultLang?: Lang;
}

function getBilingualGroupMeta(
  domain: ModuleDomain,
  group: string,
): { title: LocalizedText; description: LocalizedText; multiple: boolean } {
  const key = `${domain}/${group}`;
  const found = GROUP_META[key];
  if (found) {
    return {
      title: found.title,
      description: found.description,
      multiple: found.multiple,
    };
  }
  const title = group
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return {
    title: { en: title, id: title },
    description: { en: `Options for ${key}.`, id: `Pilihan untuk grup ${key}.` },
    multiple: group === "addons",
  };
}

function toEmbeddedModule(mod: Catalog["modules"][number]): EmbeddedWebModule {
  return {
    id: mod.frontmatter.id,
    domain: mod.frontmatter.domain,
    group: mod.frontmatter.group,
    title: mod.frontmatter.title,
    description: mod.frontmatter.description,
    order: mod.frontmatter.order,
    disciplines: [...mod.frontmatter.disciplines],
    min_level: mod.frontmatter.min_level,
    max_level: mod.frontmatter.max_level,
    provides: [...mod.frontmatter.provides],
    requires: [...mod.frontmatter.requires],
    conflicts: [...mod.frontmatter.conflicts],
    auto_include: [...mod.frontmatter.auto_include],
  };
}

export function buildWebFormPayload(
  catalog: Catalog,
  options: WebFormOptions = {},
): WebFormCatalogPayload {
  const defaultLang = options.defaultLang ?? DEFAULT_LANG;
  const sections: EmbeddedWebSection[] = [];
  let sectionIdx = 1;

  for (const domain of DOMAIN_SECTION_ORDER) {
    const domainMeta = DOMAIN_META[domain];
    const domainSelectable = catalog
      .getModulesByDomain(domain)
      .filter((mod) => !isInternalModule(mod));
    const groupNames = sortGroupNames(
      domain,
      Array.from(new Set(domainSelectable.map((m) => m.frontmatter.group))),
    );
    const groups: EmbeddedWebGroup[] = [];

    for (const group of groupNames) {
      const groupMeta = getBilingualGroupMeta(domain, group);
      const mods = domainSelectable
        .filter((m) => m.frontmatter.group === group)
        .map(toEmbeddedModule);
      if (mods.length === 0) continue;

      groups.push({
        key: `${domain}/${group}`,
        domain,
        group,
        title: groupMeta.title,
        description: groupMeta.description,
        multiple: groupMeta.multiple,
        modules: mods,
      });
    }

    if (groups.length === 0) continue;

    sections.push({
      index: String(sectionIdx).padStart(2, "0"),
      domain,
      label: domainMeta.label,
      hint: domainMeta.hint,
      description: domainMeta.description,
      guideFile: domainMeta.guideFile,
      specFile: domainMeta.specFile,
      groups,
    });
    sectionIdx += 1;
  }

  const disciplines: EmbeddedWebDiscipline[] = catalog.disciplines.map((disc) => ({
    id: disc.config.id,
    name: disc.config.name,
    description: disc.config.description,
    modes: disc.config.modes,
    exposures: disc.config.exposures,
    levels: disc.config.levels,
    warningThreshold: disc.capabilities?.guardrail.warning_threshold ?? 3,
    capabilities: disc.capabilities ? [...disc.capabilities.capabilities] : [],
  }));

  const presets: EmbeddedWebPreset[] = catalog.presets.map((p) => ({
    id: p.config.id,
    discipline: p.config.discipline,
    level: p.config.level,
    ...(p.config.mode ? { mode: p.config.mode } : {}),
    ...(p.config.exposure ? { exposure: p.config.exposure } : {}),
    cherry_picks: [...p.config.cherry_picks],
    title: p.config.title,
    description: p.config.description,
    domains: [...p.config.domains],
    modules: [...p.config.modules],
  }));

  return {
    version: catalog.version,
    defaultLang,
    repoUrl: "https://github.com/Ardiyanto24/specforge",
    cliPrefix: "pnpm dlx github:Ardiyanto24/specforge",
    levels: LEVELS,
    domains: DOMAINS,
    specDomains: SPEC_DOMAINS,
    domainGuideFiles: { ...DOMAIN_GUIDE_FILES },
    domainSpecFiles: { ...DOMAIN_SPEC_FILES },
    domainMeta: DOMAIN_META,
    capabilityLabels: CAPABILITY_LABELS,
    disciplines,
    presets,
    sections,
    allModules: catalog.modules.map(toEmbeddedModule),
  };
}

// Escape HTML-significant characters so embedded JSON can never prematurely close the script tag.
export function safeJsonForScriptTag(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function generateWebFormHtml(catalog: Catalog, options: WebFormOptions = {}): string {
  const payload = buildWebFormPayload(catalog, options);
  const selectableCount = catalog.modules.filter((m) => !isInternalModule(m)).length;
  const serialized = safeJsonForScriptTag(payload);

  // Design Read (antislop DURING):
  // Reading this as: technical architecture configurator for engineers & learners, warm editorial workbench style, dial ENERGY 1 / RHYTHM 1 / MOTION 1.
  // Palette: warm ivory/slate neutrals + single terracotta-amber forge accent (#a23e07 light / #f29d38 dark), verified >= 6.5:1 AA contrast in both themes.
  const html = `<!DOCTYPE html>
<html lang="${payload.defaultLang}" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>specforge v${payload.version} | Playbook Architecture Configurator</title>
  <style>
    :root {
      --bg: #f8f6f2;
      --surface: #ffffff;
      --surface-muted: #f0ece4;
      --border: #d9d3c7;
      --border-strong: #8a8478;
      --text: #171c22;
      --text-muted: #505862;
      --accent: #a23e07;
      --accent-hover: #863205;
      --accent-soft: #fff4ea;
      --accent-text: #8c3305;
      --accent-contrast: #ffffff;
      --ok-bg: #ecfdf3;
      --ok-border: #15803d;
      --ok-text: #14532d;
      --warn-bg: #fef6e7;
      --warn-border: #b45309;
      --warn-text: #7c3f06;
      --err-bg: #fef2f2;
      --err-border: #dc2626;
      --err-text: #991b1b;
      --focus: #a23e07;
      --radius-sm: 6px;
      --radius-md: 10px;
      --font-sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    [data-theme="dark"] {
      --bg: #13161a;
      --surface: #1b2027;
      --surface-muted: #232a33;
      --border: #333c48;
      --border-strong: #6e7987;
      --text: #edf1f5;
      --text-muted: #a6b0bc;
      --accent: #f29d38;
      --accent-hover: #f6b05c;
      --accent-soft: #2d2115;
      --accent-text: #f29d38;
      --accent-contrast: #17120c;
      --ok-bg: #12291c;
      --ok-border: #22c55e;
      --ok-text: #86efac;
      --warn-bg: #2c210e;
      --warn-border: #f59e0b;
      --warn-text: #fcd34d;
      --err-bg: #311618;
      --err-border: #f87171;
      --err-text: #fecaca;
      --focus: #f29d38;
    }

    *, *::before, *::after { box-sizing: border-box; }

    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      line-height: 1.55;
      overflow-x: hidden;
    }

    button, a[href], select, summary, input[type="checkbox"], input[type="radio"], label[for] {
      cursor: pointer;
    }

    button:disabled, input:disabled, select:disabled {
      cursor: not-allowed;
    }

    :focus-visible {
      outline: 2px solid var(--focus);
      outline-offset: 2px;
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        scroll-behavior: auto !important;
        transition: none !important;
      }
    }

    .skip-link {
      position: absolute;
      left: -9999px;
      top: 8px;
      z-index: 100;
      padding: 10px 14px;
      background: var(--accent);
      color: var(--accent-contrast);
      border-radius: var(--radius-sm);
      font-weight: 700;
      text-decoration: none;
    }

    .skip-link:focus {
      left: 12px;
    }

    .topbar {
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }

    .topbar-inner {
      max-width: 1360px;
      margin: 0 auto;
      padding: 16px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .brand {
      min-width: 0;
    }

    .brand-row {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 10px;
    }

    .brand h1 {
      margin: 0;
      font-size: clamp(1.2rem, 1.8vw, 1.48rem);
      line-height: 1.25;
      letter-spacing: -0.015em;
    }

    .version-mark {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--accent-text);
      background: var(--accent-soft);
      border: 1px solid var(--accent);
      padding: 2px 8px;
      border-radius: 4px;
    }

    .brand p {
      margin: 4px 0 0;
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .segmented {
      display: inline-flex;
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-sm);
      overflow: hidden;
      background: var(--surface);
    }

    .segmented button {
      min-height: 44px;
      min-width: 48px;
      padding: 8px 12px;
      border: 0;
      background: transparent;
      color: var(--text);
      font-weight: 700;
      font-size: 0.84rem;
    }

    .segmented button + button {
      border-left: 1px solid var(--border-strong);
    }

    .segmented button[aria-pressed="true"] {
      background: var(--accent);
      color: var(--accent-contrast);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 8px 14px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--text);
      font-size: 0.875rem;
      font-weight: 600;
      text-decoration: none;
    }

    .btn:hover:not(:disabled) {
      background: var(--surface-muted);
    }

    .btn:active:not(:disabled) {
      transform: translateY(1px);
    }

    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-contrast);
    }

    .btn-primary:hover:not(:disabled) {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
    }

    .btn-warn {
      background: var(--warn-bg);
      border-color: var(--warn-border);
      color: var(--warn-text);
    }

    .btn:disabled {
      opacity: 0.5;
    }

    .section-nav {
      border-bottom: 1px solid var(--border);
      background: var(--surface-muted);
    }

    .section-nav-inner {
      max-width: 1360px;
      margin: 0 auto;
      padding: 6px 20px;
      display: flex;
      gap: 6px;
      overflow-x: auto;
    }

    .nav-link {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      color: var(--text);
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: 600;
      white-space: nowrap;
      border: 1px solid transparent;
    }

    .nav-link:hover {
      background: var(--surface);
      border-color: var(--border);
    }

    .workspace {
      max-width: 1360px;
      margin: 0 auto;
      padding: 24px 20px 56px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) 390px;
      gap: 24px;
      align-items: start;
    }

    @media (max-width: 1040px) {
      .workspace {
        grid-template-columns: minmax(0, 1fr);
        padding: 18px 16px 44px;
        gap: 18px;
      }
      .sidebar {
        position: static;
      }
    }

    @media (max-width: 640px) {
      .topbar-inner {
        padding: 12px 14px;
      }
      .section-nav-inner {
        padding: 6px 14px;
      }
      .workspace {
        padding: 14px 14px 40px;
      }
      .panel {
        padding: 16px;
      }
    }

    .main-col {
      min-width: 0;
    }

    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      margin-bottom: 20px;
    }

    .panel h2 {
      margin: 0 0 6px;
      font-size: clamp(1.02rem, 1.4vw, 1.15rem);
      line-height: 1.3;
    }

    .panel h3 {
      margin: 14px 0 6px;
      font-size: 0.92rem;
    }

    .panel-sub {
      margin: 0 0 16px;
      font-size: 0.9rem;
      color: var(--text-muted);
    }

    .preset-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 10px;
    }

    .preset-btn {
      text-align: left;
      padding: 12px 14px;
      min-height: 44px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .preset-btn:hover {
      border-color: var(--accent);
    }

    .preset-btn[aria-pressed="true"] {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .preset-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      width: 100%;
    }

    .preset-title {
      font-weight: 700;
      font-size: 0.9rem;
    }

    .level-tag {
      font-family: var(--font-mono);
      font-size: 0.75rem;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 4px;
      background: var(--surface-muted);
      border: 1px solid var(--border-strong);
      color: var(--text);
      flex-shrink: 0;
    }

    .preset-id {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      color: var(--accent-text);
      word-break: break-all;
    }

    .preset-desc {
      font-size: 0.82rem;
      color: var(--text-muted);
    }

    .controls-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 12px;
      margin-bottom: 14px;
    }

    .field label {
      display: block;
      font-size: 0.82rem;
      font-weight: 600;
      margin-bottom: 4px;
    }

    .field input[type="text"],
    .field input[type="search"],
    .field select {
      width: 100%;
      min-height: 44px;
      padding: 8px 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--text);
      font-size: 0.9rem;
      font-family: var(--font-sans);
    }

    .level-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
      margin-bottom: 14px;
    }

    .level-card {
      text-align: left;
      padding: 12px 14px;
      min-height: 44px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .level-card:hover {
      border-color: var(--accent);
    }

    .level-card[aria-pressed="true"] {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .level-card-head {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: 0.9rem;
    }

    .level-summary-box {
      border: 1px solid var(--border);
      background: var(--bg);
      border-radius: var(--radius-sm);
      padding: 14px;
      margin-bottom: 14px;
      font-size: 0.86rem;
    }

    .level-summary-cols {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 14px;
      margin-top: 8px;
    }

    .level-summary-box ul {
      margin: 6px 0 0;
      padding-left: 18px;
    }

    .level-summary-box li {
      margin-bottom: 4px;
    }

    .warning-banner {
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--warn-border);
      background: var(--warn-bg);
      color: var(--warn-text);
      margin-bottom: 14px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 0.86rem;
    }

    .cherry-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 10px;
    }

    .cherry-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px;
      min-height: 44px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--bg);
    }

    .cherry-item.is-selected {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .cherry-item input {
      margin-top: 3px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      accent-color: var(--accent);
    }

    .cherry-why {
      margin-top: 6px;
      font-size: 0.81rem;
      color: var(--text-muted);
      border-top: 1px solid var(--border);
      padding-top: 6px;
    }

    .domain-checks {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 8px;
    }

    .domain-chip {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 12px;
      min-height: 44px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--bg);
    }

    .domain-chip.is-checked {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .domain-chip input {
      margin-top: 3px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      accent-color: var(--accent);
    }

    .domain-chip-meta {
      font-size: 0.78rem;
      color: var(--text-muted);
      display: block;
    }

    .group-block {
      padding-top: 16px;
      margin-top: 16px;
      border-top: 1px solid var(--border);
    }

    .group-block:first-of-type {
      padding-top: 0;
      margin-top: 0;
      border-top: 0;
    }

    .group-header {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;
    }

    .group-header h3 {
      margin: 0;
      font-size: 0.96rem;
    }

    .mode-tag {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
      background: var(--surface-muted);
      padding: 2px 8px;
      border-radius: 4px;
    }

    .group-desc {
      margin: 0 0 10px;
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    .option-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .option-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 12px;
      min-height: 44px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface);
    }

    .option-item:hover:not(.is-disabled) {
      border-color: var(--border-strong);
    }

    .option-item.is-selected {
      background: var(--accent-soft);
      border-color: var(--accent);
    }

    .option-item.is-disabled {
      opacity: 0.6;
      background: var(--surface-muted);
    }

    .option-item input {
      margin-top: 3px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      accent-color: var(--accent);
    }

    .option-body {
      min-width: 0;
      flex: 1;
    }

    .option-top {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px;
    }

    .option-title {
      font-weight: 600;
      font-size: 0.9rem;
    }

    .option-id {
      font-family: var(--font-mono);
      font-size: 0.77rem;
      color: var(--text-muted);
      word-break: break-all;
    }

    .option-tag {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--accent-text);
      background: var(--accent-soft);
      border: 1px solid var(--accent);
      padding: 1px 6px;
      border-radius: 4px;
    }

    .option-desc {
      font-size: 0.84rem;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .option-note {
      font-size: 0.78rem;
      color: var(--warn-text);
      margin-top: 4px;
    }

    .sidebar {
      position: sticky;
      top: 16px;
      min-width: 0;
    }

    .status-box {
      padding: 12px;
      border-radius: var(--radius-sm);
      font-size: 0.85rem;
      margin-bottom: 12px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
    }

    .status-box.is-valid {
      background: var(--ok-bg);
      border-color: var(--ok-border);
      color: var(--ok-text);
    }

    .status-box.is-error {
      background: var(--err-bg);
      border-color: var(--err-border);
      color: var(--err-text);
    }

    .status-box.is-empty {
      background: var(--warn-bg);
      border-color: var(--warn-border);
      color: var(--warn-text);
    }

    .status-list {
      margin: 6px 0 0;
      padding-left: 18px;
    }

    .file-list {
      list-style: none;
      margin: 0 0 12px;
      padding: 0;
      font-family: var(--font-mono);
      font-size: 0.78rem;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .file-list li {
      padding: 4px 8px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 4px;
      word-break: break-all;
    }

    .cmd-box {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 10px;
      font-family: var(--font-mono);
      font-size: 0.77rem;
      white-space: pre-wrap;
      word-break: break-word;
      margin: 0 0 12px;
    }

    .stack-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .action-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .feedback {
      font-size: 0.82rem;
      color: var(--accent-text);
      min-height: 20px;
      margin-top: 8px;
    }

    .hidden {
      display: none !important;
    }

    footer {
      max-width: 1360px;
      margin: 0 auto;
      padding: 16px 20px 32px;
      border-top: 1px solid var(--border);
      color: var(--text-muted);
      font-size: 0.84rem;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
    }

    footer a {
      color: var(--accent-text);
      font-weight: 600;
    }
  </style>
</head>
<body>
  <a href="#main-content" class="skip-link" id="skipLink">Skip to configurator</a>

  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <div class="brand-row">
          <h1 id="brandTitle">specforge Configurator</h1>
          <span class="version-mark">v${payload.version}</span>
        </div>
        <p id="brandSub">${payload.allModules.length} catalog modules (${selectableCount} selectable options), ${payload.presets.length} presets. Configure level, cherry-picks, and compatible modules offline.</p>
      </div>
      <div class="topbar-actions">
        <div class="segmented" role="group" aria-label="Language" id="langSwitch">
          <button type="button" id="langEnBtn" aria-pressed="${payload.defaultLang === "en" ? "true" : "false"}">EN</button>
          <button type="button" id="langIdBtn" aria-pressed="${payload.defaultLang === "id" ? "true" : "false"}">ID</button>
        </div>
        <button type="button" class="btn" id="themeToggle" aria-pressed="false">Dark Mode</button>
        <button type="button" class="btn" id="resetBtn">Reset</button>
      </div>
    </div>
  </header>

  <nav class="section-nav" aria-label="Configurator sections">
    <div class="section-nav-inner" id="sectionNav"></div>
  </nav>

  <main class="workspace" id="main-content">
    <div class="main-col">
      <section class="panel" id="sec-presets" aria-labelledby="h-presets">
        <h2 id="h-presets">1. Quick Presets (Optional)</h2>
        <p class="panel-sub" id="sub-presets">Load a validated L1 to L4 preset, then adjust level, cherry-picks, or modules to match your project.</p>
        <div class="preset-grid" id="presetGrid"></div>
      </section>

      <section class="panel" id="sec-profile" aria-labelledby="h-profile">
        <h2 id="h-profile">2. Discipline, Base Level &amp; Project Profile</h2>
        <p class="panel-sub" id="sub-profile">Choose your discipline and binding Base Level (L1 to L4). Modules above your level stay hidden unless unlocked by a cherry-pick.</p>

        <div class="controls-row">
          <div class="field">
            <label for="disciplineSelect" id="lbl-discipline">Discipline</label>
            <select id="disciplineSelect"></select>
          </div>
          <div class="field">
            <label for="projectNameInput" id="lbl-projectName">Project Name</label>
            <input type="text" id="projectNameInput" value="My Web App" placeholder="Your Project Name" />
          </div>
          <div class="field">
            <label for="projectSummaryInput" id="lbl-projectSummary">Project Summary</label>
            <input type="text" id="projectSummaryInput" value="" placeholder="Short description of what this project does" />
          </div>
        </div>

        <div class="level-grid" id="levelGrid" role="group" aria-label="Base Level"></div>
        <div class="level-summary-box" id="levelSummaryBox"></div>

        <div class="controls-row">
          <div class="field">
            <label for="modeSelect" id="lbl-mode">Architecture Mode</label>
            <select id="modeSelect"></select>
          </div>
          <div class="field" id="exposureField">
            <label for="exposureSelect" id="lbl-exposure">User Exposure Profile (L3+)</label>
            <select id="exposureSelect"></select>
          </div>
          <div class="field">
            <label for="outDirInput" id="lbl-outDir">GUIDE Output Directory</label>
            <input type="text" id="outDirInput" value="docs/guide" />
          </div>
          <div class="field">
            <label for="specDirInput" id="lbl-specDir">SPEC Directory</label>
            <input type="text" id="specDirInput" value="docs/spec" />
          </div>
        </div>
      </section>

      <section class="panel" id="sec-cherry" aria-labelledby="h-cherry">
        <h2 id="h-cherry">3. Cherry-Pick Capabilities (Optional)</h2>
        <p class="panel-sub" id="sub-cherry">Pull specific capabilities from the next level without upgrading your entire project ceremony. Selecting 3 or more from the next level shows a soft upgrade recommendation.</p>
        <div class="warning-banner hidden" id="cherryWarningBanner" role="alert" aria-live="polite"></div>
        <div class="cherry-grid" id="cherryGrid"></div>
      </section>

      <section class="panel" id="sec-domains" aria-labelledby="h-domains">
        <h2 id="h-domains">4. Active Domains &amp; Module Search</h2>
        <p class="panel-sub" id="sub-domains">Core rules and discipline deltas for each checked domain compile automatically. Filter visible options below by keyword.</p>
        <div class="controls-row">
          <div class="field">
            <label for="searchInput" id="lbl-search">Filter modules by keyword</label>
            <input type="search" id="searchInput" placeholder="e.g. nextjs, postgres, sqlc, redis, rls" />
          </div>
        </div>
        <div class="domain-checks" id="domainChecks"></div>
      </section>

      <div id="sectionsContainer"></div>
    </div>

    <aside class="sidebar" aria-label="Configuration summary">
      <section class="panel">
        <h2 id="h-summary">Summary &amp; Export</h2>
        <div id="statusBox" class="status-box" role="status" aria-live="polite"></div>
        <div id="sidebarWarning" class="status-box is-empty hidden" role="status" aria-live="polite"></div>

        <h3 id="h-specFiles">SPEC Output Files</h3>
        <ul class="file-list" id="specFilesList"></ul>

        <h3 id="h-guideFiles">Compiled GUIDE Files</h3>
        <ul class="file-list" id="guideFilesList"></ul>

        <h3 id="h-cliPreview">CLI Command</h3>
        <pre class="cmd-box" id="cliPreview"></pre>

        <div class="stack-actions">
          <button type="button" class="btn btn-primary" id="downloadProfileBtn">Download .playbook/profile.yaml</button>
          <button type="button" class="btn" id="downloadFormBtn">Download PLAYBOOK_FORM.md</button>
          <div class="action-row">
            <button type="button" class="btn" id="copyProfileBtn">Copy profile.yaml</button>
            <button type="button" class="btn" id="copyCliBtn">Copy CLI</button>
          </div>
        </div>
        <div class="feedback" id="actionFeedback" role="status" aria-live="polite"></div>
      </section>
    </aside>
  </main>

  <footer>
    <span id="footerMeta">specforge v${payload.version} (standalone offline configurator)</span>
    <a href="${payload.repoUrl}" target="_blank" rel="noopener noreferrer" id="footerRepoLink">GitHub: Ardiyanto24/specforge</a>
  </footer>

  <script id="catalog-data" type="application/json">${serialized}</script>
  <script>
    (function () {
      const DATA = JSON.parse(document.getElementById("catalog-data").textContent);
      const LEVEL_RANK = { L1: 1, L2: 2, L3: 3, L4: 4 };
      const moduleById = new Map(DATA.allModules.map((m) => [m.id, m]));
      const disciplineById = new Map(DATA.disciplines.map((d) => [d.id, d]));
      const specDomainSet = new Set(DATA.specDomains);

      const UI = {
        en: {
          skipLink: "Skip to configurator",
          brandTitle: "specforge Configurator",
          brandSub: (total, selectable, presets) =>
            total + " catalog modules (" + selectable + " selectable options), " + presets + " presets. Configure level, cherry-picks, and compatible modules offline.",
          darkMode: "Dark Mode",
          lightMode: "Light Mode",
          reset: "Reset",
          navPresets: "Presets",
          navProfile: "Level & Profile",
          navCherry: "Cherry-Picks",
          navDomains: "Domains",
          hPresets: "1. Quick Presets (Optional)",
          subPresets: "Load a validated L1 to L4 preset, then adjust level, cherry-picks, or modules to match your project.",
          hProfile: "2. Discipline, Base Level & Project Profile",
          subProfile: "Choose your discipline and binding Base Level (L1 to L4). Modules above your level stay hidden unless unlocked by a cherry-pick.",
          lblDiscipline: "Discipline",
          lblProjectName: "Project Name",
          lblProjectSummary: "Project Summary",
          phProjectName: "Your Project Name",
          phProjectSummary: "Short description of what this project does",
          lblMode: "Architecture Mode",
          lblExposure: "User Exposure Profile (L3+)",
          lblOutDir: "GUIDE Output Directory",
          lblSpecDir: "SPEC Directory",
          lblIncluded: "Included at this level",
          lblBoundaries: "Hard boundaries",
          hCherry: "3. Cherry-Pick Capabilities (Optional)",
          subCherry: "Pull specific capabilities from the next level without upgrading your entire project ceremony. Selecting 3 or more from the next level shows a soft upgrade recommendation.",
          cherryNone: "All catalog capabilities are already unlocked at L4. No cherry-picks are needed.",
          cherryWhy: "Why this matters:",
          cherryFromTo: (from, base) => "From " + from + " -> " + base,
          cherryWarning: (count, from, base) =>
            "You selected " + count + " cherry-picks from " + from + " while on Base Level " + base + ". Consider upgrading Base Level to " + from + " to avoid patchwork architecture.",
          upgradeBtn: (from) => "Upgrade Base Level to " + from,
          hDomains: "4. Active Domains & Module Search",
          subDomains: "Core rules and discipline deltas for each checked domain compile automatically. Filter visible options below by keyword.",
          lblSearch: "Filter modules by keyword",
          phSearch: "e.g. nextjs, postgres, sqlc, redis, rls",
          pureGuide: "(pure guide)",
          multiSelect: "Select 0 or more",
          singleSelect: "Select 1",
          reqPrefix: "Requires: ",
          autoPrefix: "Auto-includes: ",
          conflictWith: (title) => "Conflicts with " + title,
          missingReq: (modTitle, reqLabel) => modTitle + " requires: " + reqLabel,
          conflictPair: (a, b) => "Conflict between " + a + " and " + b,
          emptyNoDomainsTitle: "No active domains selected",
          emptyNoDomainsBody: "Check at least one domain in section 4 above to view and configure modules.",
          emptySearchTitle: "No matching modules",
          emptySearchBody: "No visible modules at this level match your search keyword. Clear the filter or change level.",
          hSummary: "Summary & Export",
          statusEmpty: "Select at least one domain to compile guides.",
          statusErrors: (n) => "Needs adjustment (" + n + "):",
          statusValid: (domains, mods, lvl) =>
            "Valid configuration (" + lvl + "): " + domains + " active domains, " + mods + " resolved modules (including _core and discipline deltas).",
          hSpecFiles: "SPEC Output Files",
          hGuideFiles: "Compiled GUIDE Files",
          hCliPreview: "CLI Command",
          noSpecFiles: "(pure guide domains only)",
          btnDownloadProfile: "Download .playbook/profile.yaml",
          btnDownloadForm: "Download PLAYBOOK_FORM.md",
          btnCopyProfile: "Copy profile.yaml",
          btnCopyCli: "Copy CLI",
          fbPreset: (id) => "Loaded preset " + id + ".",
          fbReset: "Configuration reset to defaults.",
          fbUpgraded: (lvl) => "Base Level upgraded to " + lvl + ".",
          fbDownloadedProfile: "Downloaded profile.yaml (save to .playbook/profile.yaml).",
          fbDownloadedForm: "Downloaded PLAYBOOK_FORM.md (save to .playbook/PLAYBOOK_FORM.md).",
          fbCopiedProfile: "Copied profile.yaml to clipboard.",
          fbCopiedCli: "Copied CLI command to clipboard.",
          fbCopyFailed: "Clipboard copy unavailable. Copy manually from the preview box.",
          footerMeta: (v) => "specforge v" + v + " (standalone offline configurator)",
          cliEmpty: "# Select at least one domain first.",
          adrNote: "docs/adr/ (required at L4)",
        },
        id: {
          skipLink: "Lompat ke konfigurator",
          brandTitle: "Konfigurator specforge",
          brandSub: (total, selectable, presets) =>
            total + " modul katalog (" + selectable + " opsi pilihan), " + presets + " preset. Atur level, cherry-pick, dan modul kompatibel secara offline.",
          darkMode: "Mode Gelap",
          lightMode: "Mode Terang",
          reset: "Reset",
          navPresets: "Preset",
          navProfile: "Level & Profil",
          navCherry: "Cherry-Pick",
          navDomains: "Domain",
          hPresets: "1. Preset Cepat (Opsional)",
          subPresets: "Muat preset L1 hingga L4 yang tervalidasi, lalu sesuaikan level, cherry-pick, atau modul sesuai kebutuhan proyek Anda.",
          hProfile: "2. Disiplin, Base Level & Profil Proyek",
          subProfile: "Pilih disiplin dan Base Level mengikat (L1 hingga L4). Modul di atas level proyek disembunyikan kecuali dibuka lewat cherry-pick.",
          lblDiscipline: "Disiplin",
          lblProjectName: "Nama Proyek",
          lblProjectSummary: "Ringkasan Proyek",
          phProjectName: "Nama Proyek Anda",
          phProjectSummary: "Penjelasan singkat apa yang dibangun proyek ini",
          lblMode: "Mode Arsitektur",
          lblExposure: "Profil Paparan Pengguna (L3+)",
          lblOutDir: "Folder Output GUIDE",
          lblSpecDir: "Folder SPEC",
          lblIncluded: "Termasuk di level ini",
          lblBoundaries: "Batas tegas (tidak termasuk)",
          hCherry: "3. Kemampuan Cherry-Pick (Opsional)",
          subCherry: "Tarik kemampuan tertentu dari level berikutnya tanpa menaikkan seluruh seremoni proyek. Memilih 3 atau lebih memicu peringatan rekomendasi naik level.",
          cherryNone: "Seluruh kemampuan katalog sudah terbuka di L4. Tidak ada cherry-pick yang diperlukan.",
          cherryWhy: "Mengapa ini penting:",
          cherryFromTo: (from, base) => "Dari " + from + " -> " + base,
          cherryWarning: (count, from, base) =>
            "Anda memilih " + count + " cherry-pick dari " + from + " saat berada di Base Level " + base + ". Pertimbangkan naik ke Base Level " + from + " agar arsitektur tidak tambal-sulam.",
          upgradeBtn: (from) => "Naikkan Base Level ke " + from,
          hDomains: "4. Domain Aktif & Pencarian Modul",
          subDomains: "Aturan _core dan delta disiplin untuk setiap domain aktif dikompilasi otomatis. Saring opsi di bawah dengan kata kunci.",
          lblSearch: "Cari modul berdasarkan kata kunci",
          phSearch: "mis. nextjs, postgres, sqlc, redis, rls",
          pureGuide: "(panduan murni)",
          multiSelect: "Pilih 0 atau lebih",
          singleSelect: "Pilih 1",
          reqPrefix: "Syarat: ",
          autoPrefix: "Otomatis tambah: ",
          conflictWith: (title) => "Konflik dengan " + title,
          missingReq: (modTitle, reqLabel) => modTitle + " membutuhkan: " + reqLabel,
          conflictPair: (a, b) => "Konflik antara " + a + " dan " + b,
          emptyNoDomainsTitle: "Belum ada domain aktif",
          emptyNoDomainsBody: "Centang minimal satu domain pada bagian 4 di atas untuk melihat dan memilih modul.",
          emptySearchTitle: "Tidak ada modul yang cocok",
          emptySearchBody: "Tidak ada modul terlihat di level ini yang cocok dengan kata kunci. Hapus filter atau ubah level.",
          hSummary: "Ringkasan & Ekspor",
          statusEmpty: "Pilih minimal satu domain untuk mengompilasi panduan.",
          statusErrors: (n) => "Perlu penyesuaian (" + n + "):",
          statusValid: (domains, mods, lvl) =>
            "Konfigurasi valid (" + lvl + "): " + domains + " domain aktif, " + mods + " modul terkompilasi (termasuk _core dan delta disiplin).",
          hSpecFiles: "File Output SPEC",
          hGuideFiles: "File GUIDE Terkompilasi",
          hCliPreview: "Perintah CLI",
          noSpecFiles: "(hanya domain panduan murni)",
          btnDownloadProfile: "Unduh .playbook/profile.yaml",
          btnDownloadForm: "Unduh PLAYBOOK_FORM.md",
          btnCopyProfile: "Salin profile.yaml",
          btnCopyCli: "Salin CLI",
          fbPreset: (id) => "Preset " + id + " diterapkan.",
          fbReset: "Konfigurasi direset ke standar.",
          fbUpgraded: (lvl) => "Base Level dinaikkan ke " + lvl + ".",
          fbDownloadedProfile: "profile.yaml diunduh (simpan ke .playbook/profile.yaml).",
          fbDownloadedForm: "PLAYBOOK_FORM.md diunduh (simpan ke .playbook/PLAYBOOK_FORM.md).",
          fbCopiedProfile: "profile.yaml disalin ke clipboard.",
          fbCopiedCli: "Perintah CLI disalin ke clipboard.",
          fbCopyFailed: "Gagal menyalin otomatis. Salin manual dari kotak pratinjau.",
          footerMeta: (v) => "specforge v" + v + " (konfigurator offline mandiri)",
          cliEmpty: "# Pilih minimal satu domain terlebih dulu.",
          adrNote: "docs/adr/ (wajib di L4)",
        },
      };

      const defaultDiscipline = DATA.disciplines[0] ? DATA.disciplines[0].id : "web";

      const state = {
        lang: DATA.defaultLang || "en",
        discipline: defaultDiscipline,
        level: "L2",
        mode: "",
        exposure: "",
        cherryPicks: new Set(),
        preset: null,
        domains: new Set(),
        selected: new Set(),
        projectName: "My Web App",
        summary: "",
        outDir: "docs/guide",
        specDir: "docs/spec",
        search: "",
      };

      const el = {
        skipLink: document.getElementById("skipLink"),
        brandTitle: document.getElementById("brandTitle"),
        brandSub: document.getElementById("brandSub"),
        langEnBtn: document.getElementById("langEnBtn"),
        langIdBtn: document.getElementById("langIdBtn"),
        themeToggle: document.getElementById("themeToggle"),
        resetBtn: document.getElementById("resetBtn"),
        sectionNav: document.getElementById("sectionNav"),
        hPresets: document.getElementById("h-presets"),
        subPresets: document.getElementById("sub-presets"),
        presetGrid: document.getElementById("presetGrid"),
        hProfile: document.getElementById("h-profile"),
        subProfile: document.getElementById("sub-profile"),
        lblDiscipline: document.getElementById("lbl-discipline"),
        disciplineSelect: document.getElementById("disciplineSelect"),
        lblProjectName: document.getElementById("lbl-projectName"),
        projectNameInput: document.getElementById("projectNameInput"),
        lblProjectSummary: document.getElementById("lbl-projectSummary"),
        projectSummaryInput: document.getElementById("projectSummaryInput"),
        levelGrid: document.getElementById("levelGrid"),
        levelSummaryBox: document.getElementById("levelSummaryBox"),
        lblMode: document.getElementById("lbl-mode"),
        modeSelect: document.getElementById("modeSelect"),
        exposureField: document.getElementById("exposureField"),
        lblExposure: document.getElementById("lbl-exposure"),
        exposureSelect: document.getElementById("exposureSelect"),
        lblOutDir: document.getElementById("lbl-outDir"),
        outDirInput: document.getElementById("outDirInput"),
        lblSpecDir: document.getElementById("lbl-specDir"),
        specDirInput: document.getElementById("specDirInput"),
        hCherry: document.getElementById("h-cherry"),
        subCherry: document.getElementById("sub-cherry"),
        cherryWarningBanner: document.getElementById("cherryWarningBanner"),
        cherryGrid: document.getElementById("cherryGrid"),
        hDomains: document.getElementById("h-domains"),
        subDomains: document.getElementById("sub-domains"),
        lblSearch: document.getElementById("lbl-search"),
        searchInput: document.getElementById("searchInput"),
        domainChecks: document.getElementById("domainChecks"),
        sectionsContainer: document.getElementById("sectionsContainer"),
        hSummary: document.getElementById("h-summary"),
        statusBox: document.getElementById("statusBox"),
        sidebarWarning: document.getElementById("sidebarWarning"),
        hSpecFiles: document.getElementById("h-specFiles"),
        specFilesList: document.getElementById("specFilesList"),
        hGuideFiles: document.getElementById("h-guideFiles"),
        guideFilesList: document.getElementById("guideFilesList"),
        hCliPreview: document.getElementById("h-cliPreview"),
        cliPreview: document.getElementById("cliPreview"),
        downloadProfileBtn: document.getElementById("downloadProfileBtn"),
        downloadFormBtn: document.getElementById("downloadFormBtn"),
        copyProfileBtn: document.getElementById("copyProfileBtn"),
        copyCliBtn: document.getElementById("copyCliBtn"),
        actionFeedback: document.getElementById("actionFeedback"),
        footerMeta: document.getElementById("footerMeta"),
      };

      function t(obj) {
        if (!obj) return "";
        if (typeof obj === "string") return obj;
        return obj[state.lang] || obj.en || "";
      }

      function ui() {
        return UI[state.lang] || UI.en;
      }

      function maxLvl(a, b) {
        return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
      }

      function inLevelRange(level, minL, maxL) {
        const r = LEVEL_RANK[level];
        return r >= LEVEL_RANK[minL] && r <= LEVEL_RANK[maxL || "L4"];
      }

      function normalizeDir(raw, fallback) {
        const cleaned = (raw || "").replace(/\\\\/g, "/").replace(/^\\.\\//, "").replace(/\\/+$/, "");
        return cleaned.length > 0 ? cleaned : fallback;
      }

      function getCurrentDiscipline() {
        return disciplineById.get(state.discipline) || DATA.disciplines[0];
      }

      function formatReq(ref) {
        const found = DATA.capabilityLabels[ref];
        return found ? t(found) : ref;
      }

      function applyLevelDefaults(level, preserveSelected) {
        const disc = getCurrentDiscipline();
        if (!disc) return;
        const lvlDef = disc.levels[level];
        state.level = level;

        const validModes = disc.modes.filter((m) => inLevelRange(level, m.min_level, m.max_level));
        if (!validModes.some((m) => m.id === state.mode)) {
          state.mode = lvlDef.default_mode || (validModes[0] ? validModes[0].id : "");
        }

        const validExposures = disc.exposures.filter((e) => LEVEL_RANK[level] >= LEVEL_RANK[e.min_level]);
        if (validExposures.length === 0) {
          state.exposure = "";
        } else if (!validExposures.some((e) => e.id === state.exposure)) {
          state.exposure = lvlDef.default_exposure || validExposures[0].id;
        }

        const allowedCpIds = new Set(
          disc.capabilities
            .filter((cp) => cp.allowed_base_levels.includes(level))
            .map((cp) => cp.id),
        );
        for (const cpId of Array.from(state.cherryPicks)) {
          if (!allowedCpIds.has(cpId)) state.cherryPicks.delete(cpId);
        }

        const modeDef = disc.modes.find((m) => m.id === state.mode);
        const nextDomains = new Set(lvlDef.active_domains);
        if (modeDef && modeDef.domains && modeDef.domains.length > 0) {
          for (const d of modeDef.domains) nextDomains.add(d);
        } else {
          for (const d of lvlDef.conditional_domains) nextDomains.add(d);
        }
        state.domains = nextDomains;

        if (!preserveSelected) {
          pruneInvisibleSelections();
        }
      }

      function getCherryPickContext() {
        const disc = getCurrentDiscipline();
        const unlockedDomains = new Set();
        const unlockedDomainLevels = new Map();
        const unlockedModuleLevels = new Map();
        const unlockedSpecFiles = new Set();
        const autoSelectedModules = new Set();
        const activeBundles = [];
        const byFromLevel = new Map();

        if (disc) {
          for (const cpId of state.cherryPicks) {
            const bundle = disc.capabilities.find((c) => c.id === cpId);
            if (!bundle || !bundle.allowed_base_levels.includes(state.level)) continue;
            activeBundles.push(bundle);
            const arr = byFromLevel.get(bundle.from_level) || [];
            arr.push(bundle.id);
            byFromLevel.set(bundle.from_level, arr);

            for (const d of bundle.unlock_domains) {
              unlockedDomains.add(d);
              const prev = unlockedDomainLevels.get(d);
              unlockedDomainLevels.set(d, prev ? maxLvl(prev, bundle.from_level) : bundle.from_level);
            }
            for (const sf of bundle.unlock_spec_files) unlockedSpecFiles.add(sf);
            for (const mId of [...bundle.unlock_modules, ...bundle.auto_select_modules]) {
              const prev = unlockedModuleLevels.get(mId);
              unlockedModuleLevels.set(mId, prev ? maxLvl(prev, bundle.from_level) : bundle.from_level);
            }
            for (const mId of bundle.auto_select_modules) autoSelectedModules.add(mId);
          }
        }

        const threshold = disc ? disc.warningThreshold : 3;
        const warnings = [];
        for (const [fromLevel, ids] of byFromLevel.entries()) {
          if (ids.length >= threshold) {
            warnings.push({
              count: ids.length,
              fromLevel,
              baseLevel: state.level,
              ids,
              message: ui().cherryWarning(ids.length, fromLevel, state.level),
            });
          }
        }

        return {
          activeBundles,
          unlockedDomains,
          unlockedDomainLevels,
          unlockedModuleLevels,
          unlockedSpecFiles,
          autoSelectedModules,
          warnings,
        };
      }

      function isModuleApplicableToDiscipline(mod) {
        return mod.disciplines.includes("shared") || mod.disciplines.includes(state.discipline);
      }

      function getEffectiveLevel(mod, cp) {
        let eff = state.level;
        if (mod.domain !== "bridge") {
          const domElev = cp.unlockedDomainLevels.get(mod.domain);
          if (domElev) eff = maxLvl(eff, domElev);
        }
        const modElev = cp.unlockedModuleLevels.get(mod.id);
        if (modElev) eff = maxLvl(eff, modElev);
        return eff;
      }

      function isModuleVisible(mod, cp) {
        if (!isModuleApplicableToDiscipline(mod)) return false;
        const eff = getEffectiveLevel(mod, cp);
        return inLevelRange(eff, mod.min_level, mod.max_level);
      }

      function pruneInvisibleSelections() {
        const cp = getCherryPickContext();
        for (const d of Array.from(state.domains)) {
          const core = moduleById.get(d + "/_core");
          if (core && !isModuleVisible(core, cp)) {
            state.domains.delete(d);
          }
        }
        for (const id of Array.from(state.selected)) {
          const mod = moduleById.get(id);
          if (!mod || !isModuleVisible(mod, cp)) {
            state.selected.delete(id);
          }
        }
      }

      function resolveCurrent() {
        const cp = getCherryPickContext();
        const activeDomainSet = new Set([...state.domains, ...cp.unlockedDomains]);
        const activeDomains = DATA.domains.filter((d) => activeDomainSet.has(d));
        const resolvedMap = new Map();
        const errors = [];

        function isDomActive(mod) {
          return mod.domain === "bridge" || activeDomainSet.has(mod.domain);
        }

        for (const id of state.selected) {
          const mod = moduleById.get(id);
          if (!mod || !isDomActive(mod) || !isModuleVisible(mod, cp)) continue;
          resolvedMap.set(id, mod);
        }

        for (const d of activeDomains) {
          const core = moduleById.get(d + "/_core");
          if (core && isModuleVisible(core, cp)) resolvedMap.set(core.id, core);
          const delta = moduleById.get(d + "/discipline/" + state.discipline);
          if (delta && isModuleVisible(delta, cp)) resolvedMap.set(delta.id, delta);
        }

        for (const id of cp.autoSelectedModules) {
          const mod = moduleById.get(id);
          if (mod && isDomActive(mod) && isModuleVisible(mod, cp)) {
            resolvedMap.set(id, mod);
          }
        }

        for (let pass = 0; pass < 8; pass++) {
          let added = false;
          for (const mod of Array.from(resolvedMap.values())) {
            for (const incId of mod.auto_include) {
              const incMod = moduleById.get(incId);
              if (incMod && isDomActive(incMod) && isModuleApplicableToDiscipline(incMod) && !resolvedMap.has(incId)) {
                resolvedMap.set(incId, incMod);
                added = true;
              }
            }
          }
          if (!added) break;
        }

        const hasBridge = Array.from(resolvedMap.values()).some((m) => m.domain === "bridge");
        if (hasBridge) {
          const bCore = moduleById.get("bridges/conventions/_core");
          if (bCore) resolvedMap.set(bCore.id, bCore);
        }

        const resolved = Array.from(resolvedMap.values());
        const tokens = new Set();
        for (const m of resolved) {
          tokens.add(m.id);
          for (const cap of m.provides) tokens.add(cap);
        }

        for (const m of resolved) {
          for (const req of m.requires) {
            if (!tokens.has(req)) {
              errors.push(ui().missingReq(m.title, formatReq(req)));
            }
          }
        }

        const reported = new Set();
        for (let i = 0; i < resolved.length; i++) {
          const a = resolved[i];
          const aTokens = new Set([a.id, ...a.provides]);
          for (let j = i + 1; j < resolved.length; j++) {
            const b = resolved[j];
            const bTokens = new Set([b.id, ...b.provides]);
            if (a.conflicts.some((c) => bTokens.has(c)) || b.conflicts.some((c) => aTokens.has(c))) {
              const key = [a.id, b.id].sort().join("|");
              if (!reported.has(key)) {
                reported.add(key);
                errors.push(ui().conflictPair(a.title, b.title));
              }
            }
          }
        }

        return { cp, activeDomains, activeDomainSet, resolved, resolvedMap, tokens, errors };
      }

      function checkOptionConflict(mod, res) {
        if (state.selected.has(mod.id)) return null;
        for (const existing of res.resolved) {
          if (existing.id === mod.id) continue;
          if (existing.domain === mod.domain && existing.group === mod.group) continue;
          const eTokens = new Set([existing.id, ...existing.provides]);
          const mTokens = new Set([mod.id, ...mod.provides]);
          if (mod.conflicts.some((c) => eTokens.has(c)) || existing.conflicts.some((c) => mTokens.has(c))) {
            return ui().conflictWith(existing.title);
          }
        }
        return null;
      }

      function computeSpecFiles(res) {
        const disc = getCurrentDiscipline();
        if (!disc || res.activeDomains.length === 0) return [];
        const files = [];
        const seen = new Set();
        function addFile(name) {
          if (!seen.has(name)) {
            seen.add(name);
            files.push(name);
          }
        }

        if (state.level === "L1") {
          addFile("PROJECT_BRIEF.md");
        } else if (state.level === "L2") {
          addFile("PROJECT_SPEC.md");
        } else {
          addFile("PROJECT_SPEC.md");
          addFile("FEATURE_SPEC.md");
          for (const d of res.activeDomains) {
            if (specDomainSet.has(d)) addFile(DATA.domainSpecFiles[d]);
          }
        }

        for (const sf of res.cp.unlockedSpecFiles) addFile(sf);
        return files;
      }

      function quoteYaml(val) {
        const escaped = String(val || "").replace(/\\\\/g, "\\\\\\\\").replace(/"/g, '\\\\"');
        return '"' + escaped + '"';
      }

      function buildProfileYaml() {
        const outDir = normalizeDir(state.outDir, "docs/guide");
        const specDir = normalizeDir(state.specDir, "docs/spec");
        const projectName = (state.projectName || "").trim() || "My Web App";
        const cherryList = Array.from(state.cherryPicks).sort();
        const lines = [
          "schema_version: 1",
          "lang: " + state.lang,
          "project_name: " + quoteYaml(projectName),
          "summary: " + quoteYaml((state.summary || "").trim()),
          "disciplines:",
          "  " + state.discipline + ":",
          "    level: " + state.level,
        ];
        if (state.mode) lines.push("    mode: " + state.mode);
        if (state.exposure) lines.push("    exposure: " + state.exposure);
        if (cherryList.length === 0) {
          lines.push("    cherry_picks: []");
        } else {
          lines.push("    cherry_picks:");
          for (const cpId of cherryList) lines.push("      - " + cpId);
        }
        lines.push("out_dir: " + outDir, "spec_dir: " + specDir, "");
        return lines.join("\\n");
      }

      function buildMarkdownForm(res) {
        const outDir = normalizeDir(state.outDir, "docs/guide");
        const specDir = normalizeDir(state.specDir, "docs/spec");
        const cherryList = Array.from(state.cherryPicks).sort();
        const isId = state.lang === "id";
        const lines = [
          "<!-- specforge-form:md | catalog v" + DATA.version + " | lang: " + state.lang + " -->",
          "",
          isId ? "# Formulir Pemilihan Modul Playbook (\`specforge\`)" : "# Playbook Module Selection Form (\`specforge\`)",
          "",
          isId ? "## Pengaturan Proyek" : "## Project Settings",
          "",
          "- lang: \`" + state.lang + "\`",
          "- out_dir: \`" + outDir + "\`",
          "- spec_dir: \`" + specDir + "\`",
          "- preset: \`" + (state.preset || "") + "\`",
          "- discipline: \`" + state.discipline + "\`",
          "- level: \`" + state.level + "\`",
          "- mode: \`" + (state.mode || "") + "\`",
          "- exposure: \`" + (state.exposure || "") + "\`",
          "- cherry_picks: \`" + cherryList.join(", ") + "\`",
          "",
          isId ? "## Domain Aktif" : "## Active Domains",
          "",
        ];

        for (const d of DATA.domains) {
          const mark = res.activeDomainSet.has(d) ? "x" : " ";
          lines.push("- [" + mark + "] \`" + d + "\` **" + t(DATA.domainMeta[d].label) + "**");
        }

        let secNum = 1;
        for (const sec of DATA.sections) {
          if (sec.domain !== "bridge" && !res.activeDomainSet.has(sec.domain)) continue;
          const visibleGroups = sec.groups
            .map((g) => ({ group: g, mods: g.modules.filter((m) => isModuleVisible(m, res.cp)) }))
            .filter((entry) => entry.mods.length > 0);
          if (visibleGroups.length === 0) continue;

          lines.push("", "## " + secNum + ". " + t(sec.label));
          secNum += 1;
          for (const { group, mods } of visibleGroups) {
            lines.push("", "### " + t(group.title));
            for (const m of mods) {
              const mark = state.selected.has(m.id) ? "x" : " ";
              lines.push("- [" + mark + "] \`" + m.id + "\` **" + m.title + "**: " + m.description);
            }
          }
        }
        lines.push("");
        return lines.join("\\n");
      }

      function buildCliCommand(res) {
        const outDir = normalizeDir(state.outDir, "docs/guide");
        const specDir = normalizeDir(state.specDir, "docs/spec");
        const langFlag = state.lang !== "en" ? " --lang " + state.lang : "";

        if (res.activeDomains.length === 0) {
          return ui().cliEmpty;
        }

        if (state.preset) {
          const parts = [DATA.cliPrefix + " init --preset " + state.preset];
          if (outDir !== "docs/guide") parts.push("--out " + outDir);
          if (specDir !== "docs/spec") parts.push("--spec-dir " + specDir);
          if (langFlag) parts.push(langFlag.trim());
          parts.push("--yes");
          return parts.join(" ");
        }

        const activeMods = Array.from(state.selected).filter((id) => {
          const m = moduleById.get(id);
          return m && (m.domain === "bridge" || res.activeDomainSet.has(m.domain)) && isModuleVisible(m, res.cp);
        });
        const cherryList = Array.from(state.cherryPicks).sort();

        const parts = [
          DATA.cliPrefix + " init",
          "--discipline " + state.discipline,
          "--level " + state.level,
        ];
        if (state.mode) parts.push("--mode " + state.mode);
        if (state.exposure) parts.push("--exposure " + state.exposure);
        for (const cpId of cherryList) parts.push("--cherry-pick " + cpId);
        parts.push("--domains " + res.activeDomains.join(","));
        if (activeMods.length > 0) parts.push("--modules " + activeMods.join(","));
        if (outDir !== "docs/guide") parts.push("--out " + outDir);
        if (specDir !== "docs/spec") parts.push("--spec-dir " + specDir);
        if (langFlag) parts.push(langFlag.trim());
        parts.push("--yes");
        return parts.join(" ");
      }

      function triggerDownload(filename, content, mime) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }

      function setFeedback(text) {
        el.actionFeedback.textContent = text;
      }

      function renderStaticChrome() {
        const copy = ui();
        document.documentElement.lang = state.lang;
        el.skipLink.textContent = copy.skipLink;
        el.brandTitle.textContent = copy.brandTitle;
        el.brandSub.textContent = copy.brandSub(DATA.allModules.length, ${selectableCount}, DATA.presets.length);
        el.langEnBtn.setAttribute("aria-pressed", state.lang === "en" ? "true" : "false");
        el.langIdBtn.setAttribute("aria-pressed", state.lang === "id" ? "true" : "false");
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        el.themeToggle.textContent = isDark ? copy.lightMode : copy.darkMode;
        el.resetBtn.textContent = copy.reset;
        el.hPresets.textContent = copy.hPresets;
        el.subPresets.textContent = copy.subPresets;
        el.hProfile.textContent = copy.hProfile;
        el.subProfile.textContent = copy.subProfile;
        el.lblDiscipline.textContent = copy.lblDiscipline;
        el.lblProjectName.textContent = copy.lblProjectName;
        el.lblProjectSummary.textContent = copy.lblProjectSummary;
        el.projectNameInput.placeholder = copy.phProjectName;
        el.projectSummaryInput.placeholder = copy.phProjectSummary;
        el.lblMode.textContent = copy.lblMode;
        el.lblExposure.textContent = copy.lblExposure;
        el.lblOutDir.textContent = copy.lblOutDir;
        el.lblSpecDir.textContent = copy.lblSpecDir;
        el.hCherry.textContent = copy.hCherry;
        el.subCherry.textContent = copy.subCherry;
        el.hDomains.textContent = copy.hDomains;
        el.subDomains.textContent = copy.subDomains;
        el.lblSearch.textContent = copy.lblSearch;
        el.searchInput.placeholder = copy.phSearch;
        el.hSummary.textContent = copy.hSummary;
        el.hSpecFiles.textContent = copy.hSpecFiles;
        el.hGuideFiles.textContent = copy.hGuideFiles;
        el.hCliPreview.textContent = copy.hCliPreview;
        el.downloadProfileBtn.textContent = copy.btnDownloadProfile;
        el.downloadFormBtn.textContent = copy.btnDownloadForm;
        el.copyProfileBtn.textContent = copy.btnCopyProfile;
        el.copyCliBtn.textContent = copy.btnCopyCli;
        el.footerMeta.textContent = copy.footerMeta(DATA.version);
      }

      function renderNav(res) {
        const copy = ui();
        el.sectionNav.innerHTML = "";
        const fixedLinks = [
          ["#sec-presets", copy.navPresets],
          ["#sec-profile", copy.navProfile],
          ["#sec-cherry", copy.navCherry],
          ["#sec-domains", copy.navDomains],
        ];
        for (const [href, label] of fixedLinks) {
          const a = document.createElement("a");
          a.className = "nav-link";
          a.href = href;
          a.textContent = label;
          el.sectionNav.appendChild(a);
        }
        for (const sec of DATA.sections) {
          if (sec.domain !== "bridge" && !res.activeDomainSet.has(sec.domain)) continue;
          const hasVisible = sec.groups.some((g) => g.modules.some((m) => isModuleVisible(m, res.cp)));
          if (!hasVisible) continue;
          const a = document.createElement("a");
          a.className = "nav-link";
          a.href = "#sec-" + sec.domain;
          a.textContent = t(sec.label);
          el.sectionNav.appendChild(a);
        }
      }

      function renderPresets() {
        el.presetGrid.innerHTML = "";
        const filtered = DATA.presets.filter((p) => p.discipline === state.discipline);
        for (const p of filtered) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "preset-btn";
          btn.setAttribute("aria-pressed", state.preset === p.id ? "true" : "false");

          const top = document.createElement("div");
          top.className = "preset-top";
          const title = document.createElement("span");
          title.className = "preset-title";
          title.textContent = t(p.title);
          const lvl = document.createElement("span");
          lvl.className = "level-tag";
          lvl.textContent = p.level;
          top.appendChild(title);
          top.appendChild(lvl);

          const idEl = document.createElement("span");
          idEl.className = "preset-id";
          idEl.textContent = p.id;

          const desc = document.createElement("span");
          desc.className = "preset-desc";
          desc.textContent = t(p.description);

          btn.appendChild(top);
          btn.appendChild(idEl);
          btn.appendChild(desc);

          btn.addEventListener("click", () => {
            state.preset = p.id;
            state.discipline = p.discipline;
            state.level = p.level;
            state.mode = p.mode || "";
            state.exposure = p.exposure || "";
            state.cherryPicks = new Set(p.cherry_picks || []);
            state.domains = new Set(p.domains);
            state.selected = new Set(p.modules);
            setFeedback(ui().fbPreset(p.id));
            renderAll();
          });
          el.presetGrid.appendChild(btn);
        }
      }

      function renderProfileControls() {
        const disc = getCurrentDiscipline();
        if (!disc) return;

        el.disciplineSelect.innerHTML = "";
        for (const d of DATA.disciplines) {
          const opt = document.createElement("option");
          opt.value = d.id;
          opt.textContent = t(d.name) + " (" + d.id + ")";
          if (d.id === state.discipline) opt.selected = true;
          el.disciplineSelect.appendChild(opt);
        }

        el.levelGrid.innerHTML = "";
        for (const lvl of DATA.levels) {
          const def = disc.levels[lvl];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "level-card";
          btn.setAttribute("aria-pressed", state.level === lvl ? "true" : "false");

          const head = document.createElement("div");
          head.className = "level-card-head";
          const badge = document.createElement("span");
          badge.className = "level-tag";
          badge.textContent = lvl;
          const label = document.createElement("span");
          label.textContent = t(def.title);
          head.appendChild(badge);
          head.appendChild(label);

          const summary = document.createElement("span");
          summary.className = "preset-desc";
          summary.textContent = t(def.summary);

          btn.appendChild(head);
          btn.appendChild(summary);

          btn.addEventListener("click", () => {
            state.preset = null;
            applyLevelDefaults(lvl, false);
            renderAll();
          });
          el.levelGrid.appendChild(btn);
        }

        const activeDef = disc.levels[state.level];
        const copy = ui();
        el.levelSummaryBox.innerHTML = "";
        const headStrong = document.createElement("strong");
        headStrong.textContent = state.level + ": " + t(activeDef.title);
        el.levelSummaryBox.appendChild(headStrong);

        const cols = document.createElement("div");
        cols.className = "level-summary-cols";

        const incCol = document.createElement("div");
        const incTitle = document.createElement("div");
        incTitle.innerHTML = "<strong>" + copy.lblIncluded + "</strong>";
        const incUl = document.createElement("ul");
        for (const item of activeDef.included[state.lang] || activeDef.included.en) {
          const li = document.createElement("li");
          li.textContent = item;
          incUl.appendChild(li);
        }
        incCol.appendChild(incTitle);
        incCol.appendChild(incUl);

        const boundCol = document.createElement("div");
        const boundTitle = document.createElement("div");
        boundTitle.innerHTML = "<strong>" + copy.lblBoundaries + "</strong>";
        const boundUl = document.createElement("ul");
        for (const item of activeDef.hard_boundaries[state.lang] || activeDef.hard_boundaries.en) {
          const li = document.createElement("li");
          li.textContent = item;
          boundUl.appendChild(li);
        }
        boundCol.appendChild(boundTitle);
        boundCol.appendChild(boundUl);

        cols.appendChild(incCol);
        cols.appendChild(boundCol);
        el.levelSummaryBox.appendChild(cols);

        const validModes = disc.modes.filter((m) => inLevelRange(state.level, m.min_level, m.max_level));
        el.modeSelect.innerHTML = "";
        for (const m of validModes) {
          const opt = document.createElement("option");
          opt.value = m.id;
          opt.textContent = t(m.label);
          if (m.id === state.mode) opt.selected = true;
          el.modeSelect.appendChild(opt);
        }

        const validExposures = disc.exposures.filter((e) => LEVEL_RANK[state.level] >= LEVEL_RANK[e.min_level]);
        if (validExposures.length === 0) {
          el.exposureField.classList.add("hidden");
        } else {
          el.exposureField.classList.remove("hidden");
          el.exposureSelect.innerHTML = "";
          for (const e of validExposures) {
            const opt = document.createElement("option");
            opt.value = e.id;
            opt.textContent = t(e.label);
            if (e.id === state.exposure) opt.selected = true;
            el.exposureSelect.appendChild(opt);
          }
        }
      }

      function renderCherryPicks(res) {
        const disc = getCurrentDiscipline();
        const copy = ui();
        el.cherryGrid.innerHTML = "";

        if (res.cp.warnings.length > 0) {
          const firstWarn = res.cp.warnings[0];
          el.cherryWarningBanner.classList.remove("hidden");
          el.cherryWarningBanner.innerHTML = "";
          const span = document.createElement("span");
          span.textContent = firstWarn.message;
          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "btn btn-warn";
          upBtn.textContent = copy.upgradeBtn(firstWarn.fromLevel);
          upBtn.addEventListener("click", () => {
            state.preset = null;
            applyLevelDefaults(firstWarn.fromLevel, true);
            setFeedback(ui().fbUpgraded(firstWarn.fromLevel));
            renderAll();
          });
          el.cherryWarningBanner.appendChild(span);
          el.cherryWarningBanner.appendChild(upBtn);
        } else {
          el.cherryWarningBanner.classList.add("hidden");
          el.cherryWarningBanner.innerHTML = "";
        }

        const available = disc
          ? disc.capabilities.filter((cp) => cp.allowed_base_levels.includes(state.level))
          : [];

        if (available.length === 0) {
          const p = document.createElement("p");
          p.className = "panel-sub";
          p.textContent = copy.cherryNone;
          el.cherryGrid.appendChild(p);
          return;
        }

        for (const cp of available) {
          const checked = state.cherryPicks.has(cp.id);
          const label = document.createElement("label");
          label.className = "cherry-item" + (checked ? " is-selected" : "");
          const inputId = "cp-" + cp.id;
          label.setAttribute("for", inputId);

          const input = document.createElement("input");
          input.type = "checkbox";
          input.id = inputId;
          input.checked = checked;
          input.addEventListener("change", () => {
            state.preset = null;
            if (input.checked) {
              state.cherryPicks.add(cp.id);
              for (const mId of cp.auto_select_modules) state.selected.add(mId);
            } else {
              state.cherryPicks.delete(cp.id);
              pruneInvisibleSelections();
            }
            renderAll();
          });

          const body = document.createElement("div");
          body.className = "option-body";

          const top = document.createElement("div");
          top.className = "option-top";
          const title = document.createElement("span");
          title.className = "option-title";
          title.textContent = t(cp.title);
          const tag = document.createElement("span");
          tag.className = "option-tag";
          tag.textContent = copy.cherryFromTo(cp.from_level, state.level);
          top.appendChild(title);
          top.appendChild(tag);

          const desc = document.createElement("div");
          desc.className = "option-desc";
          desc.textContent = t(cp.description);

          const why = document.createElement("div");
          why.className = "cherry-why";
          why.textContent = copy.cherryWhy + " " + t(cp.why_it_matters);

          body.appendChild(top);
          body.appendChild(desc);
          body.appendChild(why);

          label.appendChild(input);
          label.appendChild(body);
          el.cherryGrid.appendChild(label);
        }
      }

      function renderDomainChecks(res) {
        const copy = ui();
        el.domainChecks.innerHTML = "";

        for (const d of DATA.domains) {
          const core = moduleById.get(d + "/_core");
          if (core && !isModuleVisible(core, res.cp)) continue;

          const meta = DATA.domainMeta[d];
          const isLockedByCp = res.cp.unlockedDomains.has(d);
          const checked = res.activeDomainSet.has(d);

          const label = document.createElement("label");
          label.className = "domain-chip" + (checked ? " is-checked" : "");
          label.setAttribute("for", "dom-" + d);

          const input = document.createElement("input");
          input.type = "checkbox";
          input.id = "dom-" + d;
          input.checked = checked;
          input.disabled = isLockedByCp;
          input.addEventListener("change", () => {
            state.preset = null;
            if (input.checked) state.domains.add(d);
            else state.domains.delete(d);
            renderAll();
          });

          const wrap = document.createElement("span");
          const strong = document.createElement("strong");
          strong.textContent = t(meta.label);
          const sub = document.createElement("span");
          sub.className = "domain-chip-meta";
          sub.textContent = meta.specFile ? meta.guideFile + " + " + meta.specFile : meta.guideFile + " " + copy.pureGuide;
          wrap.appendChild(strong);
          wrap.appendChild(sub);

          label.appendChild(input);
          label.appendChild(wrap);
          el.domainChecks.appendChild(label);
        }
      }

      function renderSections(res) {
        const copy = ui();
        el.sectionsContainer.innerHTML = "";
        const q = state.search.trim().toLowerCase();
        let visibleSections = 0;

        for (const sec of DATA.sections) {
          if (sec.domain !== "bridge" && !res.activeDomainSet.has(sec.domain)) continue;

          const sectionEl = document.createElement("section");
          sectionEl.className = "panel";
          sectionEl.id = "sec-" + sec.domain;

          const h2 = document.createElement("h2");
          h2.textContent = sec.index + ". " + t(sec.label);
          const sub = document.createElement("p");
          sub.className = "panel-sub";
          sub.textContent = t(sec.description);
          sectionEl.appendChild(h2);
          sectionEl.appendChild(sub);

          let renderedGroups = 0;
          for (const grp of sec.groups) {
            const matchingMods = grp.modules.filter((m) => {
              if (!isModuleVisible(m, res.cp)) return false;
              if (!q) return true;
              const hay = (m.id + " " + m.title + " " + m.description + " " + t(grp.title)).toLowerCase();
              return hay.includes(q);
            });
            if (matchingMods.length === 0) continue;

            renderedGroups += 1;
            const grpEl = document.createElement("div");
            grpEl.className = "group-block";

            const gh = document.createElement("div");
            gh.className = "group-header";
            const h3 = document.createElement("h3");
            h3.textContent = t(grp.title);
            const tag = document.createElement("span");
            tag.className = "mode-tag";
            tag.textContent = grp.multiple ? copy.multiSelect : copy.singleSelect;
            gh.appendChild(h3);
            gh.appendChild(tag);

            const gd = document.createElement("p");
            gd.className = "group-desc";
            gd.textContent = t(grp.description);

            const list = document.createElement("div");
            list.className = "option-list";

            for (const m of matchingMods) {
              const isSelected = state.selected.has(m.id);
              const conflictReason = checkOptionConflict(m, res);
              const isCherryPicked = LEVEL_RANK[m.min_level] > LEVEL_RANK[state.level];

              const item = document.createElement("label");
              item.className =
                "option-item" + (isSelected ? " is-selected" : "") + (conflictReason ? " is-disabled" : "");
              const inputId = "opt-" + m.id.replace(/[^a-z0-9]/gi, "_");
              item.setAttribute("for", inputId);

              const input = document.createElement("input");
              input.type = grp.multiple ? "checkbox" : "radio";
              input.name = "grp-" + grp.key;
              input.id = inputId;
              input.checked = isSelected;
              input.disabled = Boolean(conflictReason);
              input.addEventListener("change", () => {
                state.preset = null;
                if (grp.multiple) {
                  if (input.checked) state.selected.add(m.id);
                  else state.selected.delete(m.id);
                } else {
                  for (const sibling of grp.modules) state.selected.delete(sibling.id);
                  if (input.checked) state.selected.add(m.id);
                }
                renderAll();
              });

              const body = document.createElement("div");
              body.className = "option-body";

              const top = document.createElement("div");
              top.className = "option-top";
              const titleSpan = document.createElement("span");
              titleSpan.className = "option-title";
              titleSpan.textContent = m.title;
              const idSpan = document.createElement("span");
              idSpan.className = "option-id";
              idSpan.textContent = m.id;
              top.appendChild(titleSpan);
              top.appendChild(idSpan);
              if (isCherryPicked) {
                const cpTag = document.createElement("span");
                cpTag.className = "option-tag";
                cpTag.textContent = "Cherry-pick " + m.min_level;
                top.appendChild(cpTag);
              }

              const desc = document.createElement("div");
              desc.className = "option-desc";
              desc.textContent = m.description;
              body.appendChild(top);
              body.appendChild(desc);

              const notes = [];
              if (conflictReason) notes.push(conflictReason);
              if (m.requires.length > 0) notes.push(copy.reqPrefix + m.requires.map(formatReq).join(", "));
              if (m.auto_include.length > 0) notes.push(copy.autoPrefix + m.auto_include.join(", "));
              if (notes.length > 0) {
                const noteDiv = document.createElement("div");
                noteDiv.className = "option-note";
                noteDiv.textContent = notes.join(" | ");
                body.appendChild(noteDiv);
              }

              item.appendChild(input);
              item.appendChild(body);
              list.appendChild(item);
            }

            grpEl.appendChild(gh);
            grpEl.appendChild(gd);
            grpEl.appendChild(list);
            sectionEl.appendChild(grpEl);
          }

          if (renderedGroups > 0) {
            el.sectionsContainer.appendChild(sectionEl);
            visibleSections += 1;
          }
        }

        if (visibleSections === 0) {
          const empty = document.createElement("section");
          empty.className = "panel";
          const h2 = document.createElement("h2");
          const p = document.createElement("p");
          p.className = "panel-sub";
          if (res.activeDomains.length === 0) {
            h2.textContent = copy.emptyNoDomainsTitle;
            p.textContent = copy.emptyNoDomainsBody;
          } else {
            h2.textContent = copy.emptySearchTitle;
            p.textContent = copy.emptySearchBody;
          }
          empty.appendChild(h2);
          empty.appendChild(p);
          el.sectionsContainer.appendChild(empty);
        }
      }

      function renderSummary(res) {
        const copy = ui();
        const outDir = normalizeDir(state.outDir, "docs/guide");
        const specDir = normalizeDir(state.specDir, "docs/spec");

        if (res.activeDomains.length === 0) {
          el.statusBox.className = "status-box is-empty";
          el.statusBox.textContent = copy.statusEmpty;
        } else if (res.errors.length > 0) {
          el.statusBox.className = "status-box is-error";
          el.statusBox.innerHTML = "<strong>" + copy.statusErrors(res.errors.length) + "</strong>";
          const ul = document.createElement("ul");
          ul.className = "status-list";
          for (const err of res.errors) {
            const li = document.createElement("li");
            li.textContent = err;
            ul.appendChild(li);
          }
          el.statusBox.appendChild(ul);
        } else {
          el.statusBox.className = "status-box is-valid";
          el.statusBox.textContent = copy.statusValid(res.activeDomains.length, res.resolved.length, state.level);
        }

        if (res.cp.warnings.length > 0) {
          el.sidebarWarning.classList.remove("hidden");
          el.sidebarWarning.textContent = res.cp.warnings[0].message;
        } else {
          el.sidebarWarning.classList.add("hidden");
          el.sidebarWarning.textContent = "";
        }

        el.specFilesList.innerHTML = "";
        const specFiles = computeSpecFiles(res);
        if (specFiles.length === 0) {
          const li = document.createElement("li");
          li.textContent = copy.noSpecFiles;
          el.specFilesList.appendChild(li);
        } else {
          for (const sf of specFiles) {
            const li = document.createElement("li");
            li.textContent = specDir + "/" + sf;
            el.specFilesList.appendChild(li);
          }
          const disc = getCurrentDiscipline();
          if (disc && disc.levels[state.level].requires_adr_dir) {
            const adrLi = document.createElement("li");
            adrLi.textContent = copy.adrNote;
            el.specFilesList.appendChild(adrLi);
          }
        }

        el.guideFilesList.innerHTML = "";
        for (const d of res.activeDomains) {
          const li = document.createElement("li");
          li.textContent = outDir + "/" + DATA.domainGuideFiles[d];
          el.guideFilesList.appendChild(li);
        }
        if (res.activeDomains.length > 0) {
          const mLi = document.createElement("li");
          mLi.textContent = ".playbook/manifest.json + AGENTS.md";
          el.guideFilesList.appendChild(mLi);
        }

        el.cliPreview.textContent = buildCliCommand(res);
        const disableExport = res.activeDomains.length === 0 || res.errors.length > 0;
        el.downloadFormBtn.disabled = disableExport;
        el.copyCliBtn.disabled = disableExport;
        el.downloadProfileBtn.disabled = res.activeDomains.length === 0;
        el.copyProfileBtn.disabled = res.activeDomains.length === 0;
      }

      function renderAll() {
        renderStaticChrome();
        const res = resolveCurrent();
        renderNav(res);
        renderPresets();
        renderProfileControls();
        renderCherryPicks(res);
        renderDomainChecks(res);
        renderSections(res);
        renderSummary(res);
      }

      el.langEnBtn.addEventListener("click", () => {
        state.lang = "en";
        renderAll();
      });

      el.langIdBtn.addEventListener("click", () => {
        state.lang = "id";
        renderAll();
      });

      el.themeToggle.addEventListener("click", () => {
        const root = document.documentElement;
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        el.themeToggle.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
        renderStaticChrome();
      });

      el.resetBtn.addEventListener("click", () => {
        state.preset = null;
        state.discipline = defaultDiscipline;
        state.cherryPicks = new Set();
        state.selected = new Set();
        state.projectName = "My Web App";
        state.summary = "";
        state.outDir = "docs/guide";
        state.specDir = "docs/spec";
        state.search = "";
        el.projectNameInput.value = state.projectName;
        el.projectSummaryInput.value = "";
        el.outDirInput.value = state.outDir;
        el.specDirInput.value = state.specDir;
        el.searchInput.value = "";
        applyLevelDefaults("L2", false);
        setFeedback(ui().fbReset);
        renderAll();
      });

      el.disciplineSelect.addEventListener("change", () => {
        state.preset = null;
        state.discipline = el.disciplineSelect.value;
        state.cherryPicks = new Set();
        state.selected = new Set();
        applyLevelDefaults(state.level, false);
        renderAll();
      });

      el.modeSelect.addEventListener("change", () => {
        state.preset = null;
        state.mode = el.modeSelect.value;
        applyLevelDefaults(state.level, true);
        renderAll();
      });

      el.exposureSelect.addEventListener("change", () => {
        state.preset = null;
        state.exposure = el.exposureSelect.value;
        renderSummary(resolveCurrent());
      });

      el.projectNameInput.addEventListener("input", () => {
        state.projectName = el.projectNameInput.value;
      });

      el.projectSummaryInput.addEventListener("input", () => {
        state.summary = el.projectSummaryInput.value;
      });

      el.outDirInput.addEventListener("input", () => {
        state.outDir = el.outDirInput.value;
        renderSummary(resolveCurrent());
      });

      el.specDirInput.addEventListener("input", () => {
        state.specDir = el.specDirInput.value;
        renderSummary(resolveCurrent());
      });

      el.searchInput.addEventListener("input", () => {
        state.search = el.searchInput.value;
        renderSections(resolveCurrent());
      });

      el.downloadProfileBtn.addEventListener("click", () => {
        triggerDownload("profile.yaml", buildProfileYaml(), "text/yaml;charset=utf-8");
        setFeedback(ui().fbDownloadedProfile);
      });

      el.downloadFormBtn.addEventListener("click", () => {
        const res = resolveCurrent();
        triggerDownload("PLAYBOOK_FORM.md", buildMarkdownForm(res), "text/markdown;charset=utf-8");
        setFeedback(ui().fbDownloadedForm);
      });

      el.copyProfileBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(buildProfileYaml());
          setFeedback(ui().fbCopiedProfile);
        } catch {
          setFeedback(ui().fbCopyFailed);
        }
      });

      el.copyCliBtn.addEventListener("click", async () => {
        const text = buildCliCommand(resolveCurrent());
        try {
          await navigator.clipboard.writeText(text);
          setFeedback(ui().fbCopiedCli);
        } catch {
          setFeedback(ui().fbCopyFailed);
        }
      });

      applyLevelDefaults("L2", false);
      renderAll();
    })();
  </script>
</body>
</html>
`;

  return html.replace(/\r\n/g, "\n");
}
