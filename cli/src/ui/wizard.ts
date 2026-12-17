import * as clack from "@clack/prompts";
import type { Catalog, DisciplinesSelectionMap } from "../core/catalog.js";
import {
  DOMAIN_SECTION_ORDER,
  getDomainLabel,
  getGroupMeta,
  isMultiSelectGroup,
  sortGroupNames,
} from "../core/groups.js";
import { DEFAULT_LANG, getMessages, pickText, type Lang } from "../core/i18n.js";
import { getCompatibleOptions } from "../core/resolver.js";
import {
  DOMAINS,
  LEVELS,
  compareLevels,
  isLevelInRange,
  type DisciplineProfileEntry,
  type Domain,
  type Level,
} from "../core/schema.js";
import { collectCherryPickWarnings, deriveProfileDomains } from "../core/spec-checklist.js";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export interface PromptAdapter {
  intro(title: string): void;
  outro(message: string): void;
  note(message: string, title?: string): void;
  cancel(message: string): void;
  isCancel(value: unknown): value is symbol;
  select<T extends string>(opts: {
    message: string;
    options: SelectOption<T>[];
    initialValue?: T;
  }): Promise<T | symbol>;
  multiselect<T extends string>(opts: {
    message: string;
    options: SelectOption<T>[];
    initialValues?: T[];
    required?: boolean;
  }): Promise<T[] | symbol>;
  text(opts: {
    message: string;
    placeholder?: string;
    defaultValue?: string;
    initialValue?: string;
  }): Promise<string | symbol>;
}

export const clackPromptAdapter: PromptAdapter = {
  intro: (title) => clack.intro(title),
  outro: (message) => clack.outro(message),
  note: (message, title) => clack.note(message, title),
  cancel: (message) => clack.cancel(message),
  isCancel: (value): value is symbol => clack.isCancel(value),
  select: (opts) =>
    clack.select({
      message: opts.message,
      options: opts.options as Parameters<typeof clack.select>[0]["options"],
      initialValue: opts.initialValue,
    }) as Promise<never>,
  multiselect: (opts) =>
    clack.multiselect({
      message: opts.message,
      options: opts.options as Parameters<typeof clack.multiselect>[0]["options"],
      initialValues: opts.initialValues,
      required: opts.required,
    }) as Promise<never>,
  text: (opts) => clack.text(opts),
};

export interface WizardInitialSelection {
  disciplines?: DisciplinesSelectionMap;
  domains?: readonly Domain[];
  preset?: string | null;
  selected?: readonly string[];
  outDir?: string;
  specDir?: string;
}

export interface WizardOptions {
  mode?: "init" | "reconfigure";
  lang?: Lang;
  initialSelection?: WizardInitialSelection;
  defaultOutDir?: string;
  defaultSpecDir?: string;
  prompts?: PromptAdapter;
}

export interface WizardResult {
  disciplines: Record<string, DisciplineProfileEntry>;
  domains: Domain[];
  preset: string | null;
  selected: string[];
  outDir: string;
  specDir: string;
}

export async function runWizard(
  catalog: Catalog,
  options: WizardOptions = {},
): Promise<WizardResult | null> {
  const prompts = options.prompts ?? clackPromptAdapter;
  const lang = options.lang ?? DEFAULT_LANG;
  const messages = getMessages(lang);
  const mode = options.mode ?? "init";
  const initial = options.initialSelection;
  const defaultOutDir = initial?.outDir ?? options.defaultOutDir ?? "docs/guide";
  const defaultSpecDir = initial?.specDir ?? options.defaultSpecDir ?? "docs/spec";

  prompts.intro(
    mode === "reconfigure"
      ? `specforge reconfigure (v${catalog.version})`
      : `specforge init (v${catalog.version})`,
  );

  if (mode === "init" && catalog.presets.length > 0 && !initial?.disciplines) {
    const modeOptions: SelectOption<string>[] = [
      ...catalog.presets.map((p) => ({
        value: `preset:${p.config.id}`,
        label: `Preset [${p.config.level}]: ${pickText(p.config.title, lang)}`,
        hint: `${p.config.id} (${p.config.domains.join(", ")})`,
      })),
      {
        value: "custom",
        label:
          lang === "id"
            ? "Custom (pilih disiplin, level, domain, dan modul manual)"
            : "Custom (choose discipline, level, domains, and modules manually)",
        hint: lang === "id" ? "wizard interaktif" : "interactive wizard",
      },
    ];

    const pickedMode = await prompts.select({
      message:
        lang === "id"
          ? "Pilih preset siap pakai atau konfigurasi custom:"
          : "Select a ready-made preset or custom configuration:",
      options: modeOptions,
      initialValue: initial?.preset ? `preset:${initial.preset}` : undefined,
    });
    if (prompts.isCancel(pickedMode)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }

    if (pickedMode.startsWith("preset:")) {
      const presetId = pickedMode.slice("preset:".length);
      const preset = catalog.getPreset(presetId);
      if (!preset) {
        prompts.cancel(messages.errors.unknownPreset(presetId));
        return null;
      }

      const outDirInput = await prompts.text({
        message: messages.wizard.outDirPrompt,
        placeholder: defaultOutDir,
        defaultValue: defaultOutDir,
        initialValue: defaultOutDir,
      });
      if (prompts.isCancel(outDirInput)) {
        prompts.cancel(messages.common.cancelled);
        return null;
      }

      return {
        disciplines: {
          [preset.config.discipline]: {
            level: preset.config.level,
            ...(preset.config.mode ? { mode: preset.config.mode } : {}),
            ...(preset.config.exposure ? { exposure: preset.config.exposure } : {}),
            cherry_picks: [...preset.config.cherry_picks],
          },
        },
        domains: [...preset.config.domains],
        preset: preset.config.id,
        selected: [...preset.config.modules],
        outDir: outDirInput.trim() || defaultOutDir,
        specDir: defaultSpecDir,
      };
    }
  }

  const initialDiscEntries = Object.entries(initial?.disciplines ?? {});
  const initialDiscId = initialDiscEntries[0]?.[0];
  const initialDiscEntry = initialDiscEntries[0]?.[1];

  let disciplineId: string;
  if (catalog.disciplines.length === 1) {
    disciplineId = catalog.disciplines[0]!.config.id;
  } else if (catalog.disciplines.length > 1) {
    const pickedDisc = await prompts.select<string>({
      message: messages.wizard.selectDiscipline,
      options: catalog.disciplines.map((d) => ({
        value: d.config.id,
        label: pickText(d.config.name, lang),
        hint: pickText(d.config.description, lang),
      })),
      initialValue: initialDiscId,
    });
    if (prompts.isCancel(pickedDisc)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    disciplineId = pickedDisc;
  } else {
    disciplineId = initialDiscId ?? "web";
  }

  const loadedDisc = catalog.getDiscipline(disciplineId);

  const levelOptions: SelectOption<Level>[] = LEVELS.map((level) => {
    const def = loadedDisc?.config.levels[level];
    return {
      value: level,
      label: def ? `${level} - ${pickText(def.title, lang)}` : level,
      hint: def ? pickText(def.summary, lang) : undefined,
    };
  });

  const pickedLevel = await prompts.select<Level>({
    message: messages.wizard.selectLevel,
    options: levelOptions,
    initialValue: initialDiscEntry?.level ?? "L2",
  });
  if (prompts.isCancel(pickedLevel)) {
    prompts.cancel(messages.common.cancelled);
    return null;
  }

  let selectedMode: string | undefined = initialDiscEntry?.mode;
  const availableModes = (loadedDisc?.config.modes ?? []).filter((m) =>
    isLevelInRange(pickedLevel, m.min_level, m.max_level),
  );
  if (availableModes.length === 1) {
    selectedMode = availableModes[0]!.id;
  } else if (availableModes.length > 1) {
    const pickedMode = await prompts.select<string>({
      message: messages.wizard.selectMode,
      options: availableModes.map((m) => ({
        value: m.id,
        label: pickText(m.label, lang),
        hint: pickText(m.description, lang),
      })),
      initialValue:
        selectedMode && availableModes.some((m) => m.id === selectedMode)
          ? selectedMode
          : loadedDisc?.config.levels[pickedLevel].default_mode,
    });
    if (prompts.isCancel(pickedMode)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    selectedMode = pickedMode;
  } else {
    selectedMode = undefined;
  }

  let selectedExposure: string | undefined = initialDiscEntry?.exposure;
  const availableExposures = (loadedDisc?.config.exposures ?? []).filter(
    (e) => compareLevels(pickedLevel, e.min_level) >= 0,
  );
  if (availableExposures.length > 0) {
    const pickedExposure = await prompts.select<string>({
      message: messages.wizard.selectExposure,
      options: availableExposures.map((e) => ({
        value: e.id,
        label: pickText(e.label, lang),
        hint: pickText(e.description, lang),
      })),
      initialValue:
        selectedExposure && availableExposures.some((e) => e.id === selectedExposure)
          ? selectedExposure
          : loadedDisc?.config.levels[pickedLevel].default_exposure,
    });
    if (prompts.isCancel(pickedExposure)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    selectedExposure = pickedExposure;
  } else {
    selectedExposure = undefined;
  }

  const availableCherryPicks = catalog.getCapabilitiesForLevel(disciplineId, pickedLevel);
  let selectedCherryPicks: string[] = [];
  if (availableCherryPicks.length > 0) {
    const initialCpSet = new Set(initialDiscEntry?.cherry_picks ?? []);
    const pickedCp = await prompts.multiselect<string>({
      message: messages.wizard.selectCherryPicks,
      options: availableCherryPicks.map((cp) => ({
        value: cp.id,
        label: `${pickText(cp.title, lang)} (${cp.from_level})`,
        hint: pickText(cp.why_it_matters, lang),
      })),
      initialValues: availableCherryPicks
        .map((cp) => cp.id)
        .filter((id) => initialCpSet.has(id)),
      required: false,
    });
    if (prompts.isCancel(pickedCp)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    selectedCherryPicks = pickedCp;
  }

  const disciplines: Record<string, DisciplineProfileEntry> = {
    [disciplineId]: {
      level: pickedLevel,
      ...(selectedMode ? { mode: selectedMode } : {}),
      ...(selectedExposure ? { exposure: selectedExposure } : {}),
      cherry_picks: selectedCherryPicks,
    },
  };

  const warnings = collectCherryPickWarnings(catalog, disciplines, lang);
  for (const warning of warnings) {
    prompts.note(warning.message, messages.common.warning);
  }

  const derivedDomains = deriveProfileDomains(catalog, disciplines);
  const initialDomains =
    initial?.domains && initial.domains.length > 0
      ? DOMAINS.filter((d) => initial.domains!.includes(d) || derivedDomains.includes(d))
      : derivedDomains;

  const pickedDomains = await prompts.multiselect<Domain>({
    message: messages.wizard.selectDomains,
    options: DOMAINS.map((domain) => {
      const { label, hint } = getDomainLabel(domain, lang);
      return { value: domain, label, hint };
    }),
    initialValues: initialDomains,
    required: true,
  });
  if (prompts.isCancel(pickedDomains)) {
    prompts.cancel(messages.common.cancelled);
    return null;
  }

  const activeSet = new Set<Domain>(pickedDomains);
  const activeDomains = DOMAINS.filter((d) => activeSet.has(d));
  const initialSelectedSet = new Set<string>(initial?.selected ?? []);
  const selected: string[] = [];

  for (const domain of DOMAIN_SECTION_ORDER) {
    if (domain !== "bridge" && !activeSet.has(domain)) {
      continue;
    }

    const visibleDomainModules = catalog.getVisibleModules({
      disciplines,
      domain,
      includeInternal: false,
    });
    if (visibleDomainModules.length === 0) {
      continue;
    }

    const groups = sortGroupNames(
      domain,
      Array.from(new Set(visibleDomainModules.map((m) => m.frontmatter.group))),
    );

    for (const group of groups) {
      const groupModules = visibleDomainModules.filter((m) => m.frontmatter.group === group);
      const { compatible } = getCompatibleOptions(catalog, {
        disciplines,
        activeDomains,
        currentSelection: selected,
        candidates: groupModules,
        lang,
      });

      if (compatible.length === 0) {
        continue;
      }

      const groupMeta = getGroupMeta(domain, group, lang);
      const isMulti = isMultiSelectGroup(domain, group);
      const promptOptions: SelectOption<string>[] = compatible.map((mod) => ({
        value: mod.frontmatter.id,
        label: mod.frontmatter.title,
        hint: mod.frontmatter.description,
      }));

      if (isMulti) {
        const preselected = compatible
          .map((m) => m.frontmatter.id)
          .filter((id) => initialSelectedSet.has(id));

        const picked = await prompts.multiselect<string>({
          message: `[${domain}] ${messages.wizard.selectGroupMulti(groupMeta.title)}`,
          options: promptOptions,
          initialValues: preselected,
          required: false,
        });
        if (prompts.isCancel(picked)) {
          prompts.cancel(messages.common.cancelled);
          return null;
        }
        selected.push(...picked);
      } else {
        const preselected = compatible.find((m) =>
          initialSelectedSet.has(m.frontmatter.id),
        )?.frontmatter.id;

        const picked = await prompts.select<string>({
          message: `[${domain}] ${messages.wizard.selectGroupSingle(groupMeta.title)}`,
          options: promptOptions,
          initialValue: preselected,
        });
        if (prompts.isCancel(picked)) {
          prompts.cancel(messages.common.cancelled);
          return null;
        }
        selected.push(picked);
      }
    }
  }

  let outDir = defaultOutDir;
  let specDir = defaultSpecDir;
  if (mode === "init") {
    const outDirInput = await prompts.text({
      message: messages.wizard.outDirPrompt,
      placeholder: defaultOutDir,
      defaultValue: defaultOutDir,
      initialValue: defaultOutDir,
    });
    if (prompts.isCancel(outDirInput)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    outDir = outDirInput.trim() || defaultOutDir;

    const specDirInput = await prompts.text({
      message: messages.wizard.specDirPrompt,
      placeholder: defaultSpecDir,
      defaultValue: defaultSpecDir,
      initialValue: defaultSpecDir,
    });
    if (prompts.isCancel(specDirInput)) {
      prompts.cancel(messages.common.cancelled);
      return null;
    }
    specDir = specDirInput.trim() || defaultSpecDir;
  }

  return {
    disciplines,
    domains: activeDomains,
    preset: null,
    selected: Array.from(new Set(selected)),
    outDir,
    specDir,
  };
}
