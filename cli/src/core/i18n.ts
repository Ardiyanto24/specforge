export const LANGS = ["en", "id"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";

export interface LocalizedText {
  en: string;
  id: string;
}

export function isLang(value: string): value is Lang {
  return value === "en" || value === "id";
}

export function parseLang(value: string | undefined | null, fallback: Lang = DEFAULT_LANG): Lang {
  if (value === undefined || value === null || value.trim() === "") {
    return fallback;
  }
  const normalized = value.trim().toLowerCase();
  if (isLang(normalized)) {
    return normalized;
  }
  throw new Error(`Unsupported language "${value}". Expected one of: ${LANGS.join(", ")}.`);
}

export function pickText(text: LocalizedText, lang: Lang): string {
  return text[lang];
}

export interface CliMessages {
  cli: {
    description: string;
    langOption: string;
    banner: string;
  };
  common: {
    done: string;
    cancelled: string;
    dryRun: string;
    skippedExisting: string;
    written: string;
    updated: string;
    warning: string;
    error: string;
    nextSteps: string;
    yes: string;
    no: string;
  };
  errors: {
    unknownLang: (value: string) => string;
    invalidProfile: (path: string, detail: string) => string;
    missingProfile: (path: string) => string;
    missingManifest: (path: string) => string;
    invalidForm: (path: string, detail: string) => string;
    resolutionFailed: string;
    validationFailed: (errorCount: number) => string;
    unknownDiscipline: (id: string) => string;
    unknownPreset: (id: string) => string;
  };
  warnings: {
    cherryPickThreshold: (count: number, fromLevel: string, baseLevel: string) => string;
    agentsMdUntouched: (hint: string) => string;
    specFilesPreserved: (count: number) => string;
  };
  commands: {
    start: {
      description: string;
      created: (path: string) => string;
      nextStepHint: string;
    };
    kickoff: {
      description: string;
      summary: (discipline: string, level: string) => string;
      nextStepHint: string;
    };
    form: {
      description: string;
      created: (path: string) => string;
    };
    init: {
      description: string;
      compiled: (count: number, outDir: string) => string;
      dryRunHeader: string;
    };
    update: {
      description: string;
      updated: (count: number, outDir: string) => string;
      untouchedNote: string;
    };
    reconfigure: {
      description: string;
      levelUpgraded: (fromLevel: string, toLevel: string) => string;
      recompiled: (count: number, outDir: string) => string;
    };
    list: {
      description: string;
      disciplinesHeader: string;
      levelsHeader: string;
      cherryPicksHeader: string;
      presetsHeader: string;
      modulesHeader: string;
    };
    validate: {
      description: string;
      passed: (moduleCount: number, presetCount: number) => string;
      failed: (errorCount: number) => string;
    };
  };
  wizard: {
    selectDiscipline: string;
    selectLevel: string;
    selectMode: string;
    selectExposure: string;
    selectCherryPicks: string;
    selectDomains: string;
    selectGroupSingle: (groupTitle: string) => string;
    selectGroupMulti: (groupTitle: string) => string;
    outDirPrompt: string;
    specDirPrompt: string;
    confirmProceed: string;
    incompatibleSuffix: (reason: string) => string;
  };
  guide: {
    compiledBanner: (domainLabel: string) => string;
    generatedBy: (version: string) => string;
    profileLabel: string;
    levelLabel: string;
    cherryPicksLabel: string;
    presetLabel: string;
    activeModulesLabel: string;
    pairedSpecLabel: string;
    pairedSpecNone: string;
    checklistHeading: string;
    aiExecutionNote: string;
  };
}

const MESSAGES: Readonly<Record<Lang, CliMessages>> = {
  en: {
    cli: {
      description:
        "Unified multi-discipline playbook & CLI composer for AI coding agents (L1-L4 leveling + paired SPEC/GUIDE).",
      langOption: "Output and interaction language (en | id)",
      banner: "specforge",
    },
    common: {
      done: "Done",
      cancelled: "Operation cancelled.",
      dryRun: "Dry run (no files written)",
      skippedExisting: "Skipped existing",
      written: "Written",
      updated: "Updated",
      warning: "Warning",
      error: "Error",
      nextSteps: "Next steps",
      yes: "Yes",
      no: "No",
    },
    errors: {
      unknownLang: (value) => `Unsupported language "${value}". Use "en" or "id".`,
      invalidProfile: (path, detail) => `Invalid profile at ${path}: ${detail}`,
      missingProfile: (path) =>
        `Profile file not found at ${path}. Run "specforge start" and complete discovery, or pass --discipline and --level.`,
      missingManifest: (path) =>
        `Manifest file not found at ${path}. Run "specforge init" first.`,
      invalidForm: (path, detail) => `Invalid playbook form at ${path}: ${detail}`,
      resolutionFailed: "Module compatibility resolution failed:",
      validationFailed: (errorCount) =>
        `Catalog validation failed with ${errorCount} error(s).`,
      unknownDiscipline: (id) => `Unknown discipline "${id}".`,
      unknownPreset: (id) => `Unknown preset "${id}".`,
    },
    warnings: {
      cherryPickThreshold: (count, fromLevel, baseLevel) =>
        `You selected ${count} cherry-pick capabilities from ${fromLevel} while on Base Level ${baseLevel}. Consider upgrading your Base Level to ${fromLevel} to avoid patchwork architecture.`,
      agentsMdUntouched: (hint) =>
        `Existing AGENTS.md was preserved. ${hint} Pass --force-agents to regenerate it.`,
      specFilesPreserved: (count) =>
        `Preserved ${count} existing file(s) under docs/spec/ without overwriting.`,
    },
    commands: {
      start: {
        description: "Generate .playbook/DISCOVERY_GUIDE.md for Stage 1-2 project discovery.",
        created: (path) => `Discovery guide ready at ${path}`,
        nextStepHint:
          "Ask your AI agent to read .playbook/DISCOVERY_GUIDE.md, run the discovery interview, and write .playbook/profile.yaml. Then run: specforge kickoff",
      },
      kickoff: {
        description:
          "Generate profile-filtered .playbook/SPEC_CHECKLIST.md, .playbook/PLAYBOOK_FORM.md, and docs/spec/ templates.",
        summary: (discipline, level) => `Kickoff prepared for ${discipline} (${level}).`,
        nextStepHint:
          "Review docs/spec/ and check your choices in .playbook/PLAYBOOK_FORM.md, then run: specforge init --config .playbook/PLAYBOOK_FORM.md",
      },
      form: {
        description: "Generate a standalone Markdown or YAML playbook selection form.",
        created: (path) => `Selection form written to ${path}`,
      },
      init: {
        description:
          "Compile docs/guide/*_GUIDE.md, root AGENTS.md, and .playbook/manifest.json.",
        compiled: (count, outDir) => `Compiled ${count} guide file(s) into ${outDir}.`,
        dryRunHeader: "Dry run preview of resolved modules and files:",
      },
      update: {
        description:
          "Recompile docs/guide/*_GUIDE.md from the latest catalog without modifying AGENTS.md or docs/spec/.",
        updated: (count, outDir) => `Recompiled ${count} guide file(s) in ${outDir}.`,
        untouchedNote: "AGENTS.md and docs/spec/ were left untouched.",
      },
      reconfigure: {
        description:
          "Change selected modules, cherry-picks, language, or upgrade Base Level non-destructively.",
        levelUpgraded: (fromLevel, toLevel) =>
          `Upgraded Base Level from ${fromLevel} to ${toLevel} (existing docs/spec/ files preserved).`,
        recompiled: (count, outDir) => `Recompiled ${count} guide file(s) in ${outDir}.`,
      },
      list: {
        description: "List available disciplines, levels, cherry-picks, presets, or modules.",
        disciplinesHeader: "Disciplines",
        levelsHeader: "Binding Levels",
        cherryPicksHeader: "Cherry-Pick Capabilities",
        presetsHeader: "Presets",
        modulesHeader: "Modules",
      },
      validate: {
        description: "Validate all modules, discipline registries, cherry-picks, and presets.",
        passed: (moduleCount, presetCount) =>
          `Catalog valid: ${moduleCount} modules and ${presetCount} presets verified with 0 errors.`,
        failed: (errorCount) => `Catalog validation failed with ${errorCount} error(s).`,
      },
    },
    wizard: {
      selectDiscipline: "Select primary discipline",
      selectLevel: "Select project Base Level (L1-L4)",
      selectMode: "Select architecture mode",
      selectExposure: "Select user exposure profile",
      selectCherryPicks: "Select optional cherry-pick capabilities (if any)",
      selectDomains: "Select active domains to compile",
      selectGroupSingle: (groupTitle) => `Select ${groupTitle}`,
      selectGroupMulti: (groupTitle) => `Select ${groupTitle} (multi-select)`,
      outDirPrompt: "Output directory for compiled *_GUIDE.md files",
      specDirPrompt: "Directory for project SPEC documents",
      confirmProceed: "Proceed with writing files?",
      incompatibleSuffix: (reason) => `(incompatible: ${reason})`,
    },
    guide: {
      compiledBanner: (domainLabel) => `AI INSTRUCTION GUIDE: ${domainLabel}`,
      generatedBy: (version) => `Generated by specforge v${version}`,
      profileLabel: "Profile",
      levelLabel: "Base Level",
      cherryPicksLabel: "Cherry-Picks",
      presetLabel: "Preset",
      activeModulesLabel: "Active Modules",
      pairedSpecLabel: "Paired SPEC",
      pairedSpecNone: "None (pure execution guide)",
      checklistHeading: "Validation Checklist",
      aiExecutionNote:
        "Follow every rule below during implementation. When a rule conflicts with project SPEC files, SPEC takes precedence over GUIDE.",
    },
  },
  id: {
    cli: {
      description:
        "Playbook & CLI composer multi-disiplin terpadu untuk AI coding agent (leveling L1-L4 + pasangan SPEC/GUIDE).",
      langOption: "Bahasa output dan interaksi (en | id)",
      banner: "specforge",
    },
    common: {
      done: "Selesai",
      cancelled: "Proses dibatalkan.",
      dryRun: "Simulasi dry-run (tidak ada file yang ditulis)",
      skippedExisting: "Dilewati (sudah ada)",
      written: "Ditulis",
      updated: "Diperbarui",
      warning: "Peringatan",
      error: "Galat",
      nextSteps: "Langkah selanjutnya",
      yes: "Ya",
      no: "Tidak",
    },
    errors: {
      unknownLang: (value) => `Bahasa "${value}" tidak didukung. Gunakan "en" atau "id".`,
      invalidProfile: (path, detail) => `Profil tidak valid di ${path}: ${detail}`,
      missingProfile: (path) =>
        `File profil tidak ditemukan di ${path}. Jalankan "specforge start" dan selesaikan discovery, atau berikan --discipline dan --level.`,
      missingManifest: (path) =>
        `File manifest tidak ditemukan di ${path}. Jalankan "specforge init" terlebih dahulu.`,
      invalidForm: (path, detail) => `Form playbook tidak valid di ${path}: ${detail}`,
      resolutionFailed: "Resolusi kompatibilitas modul gagal:",
      validationFailed: (errorCount) =>
        `Validasi katalog gagal dengan ${errorCount} galat.`,
      unknownDiscipline: (id) => `Disiplin "${id}" tidak dikenal.`,
      unknownPreset: (id) => `Preset "${id}" tidak dikenal.`,
    },
    warnings: {
      cherryPickThreshold: (count, fromLevel, baseLevel) =>
        `Anda memilih ${count} kemampuan cherry-pick dari ${fromLevel} saat berada di Base Level ${baseLevel}. Pertimbangkan naik ke Base Level ${fromLevel} agar arsitektur tidak tambal-sulam.`,
      agentsMdUntouched: (hint) =>
        `AGENTS.md yang sudah ada tetap dipertahankan. ${hint} Gunakan --force-agents untuk membuatnya ulang.`,
      specFilesPreserved: (count) =>
        `Mempertahankan ${count} file yang sudah ada di docs/spec/ tanpa menimpanya.`,
    },
    commands: {
      start: {
        description: "Menurunkan .playbook/DISCOVERY_GUIDE.md untuk tahap discovery 1-2.",
        created: (path) => `Panduan discovery siap di ${path}`,
        nextStepHint:
          "Minta AI agent membaca .playbook/DISCOVERY_GUIDE.md, menjalankan wawancara discovery, lalu menulis .playbook/profile.yaml. Setelah itu jalankan: specforge kickoff",
      },
      kickoff: {
        description:
          "Menurunkan .playbook/SPEC_CHECKLIST.md, .playbook/PLAYBOOK_FORM.md, dan template docs/spec/ sesuai profil.",
        summary: (discipline, level) => `Kickoff disiapkan untuk ${discipline} (${level}).`,
        nextStepHint:
          "Lengkapi docs/spec/ dan centang pilihan pada .playbook/PLAYBOOK_FORM.md, lalu jalankan: specforge init --config .playbook/PLAYBOOK_FORM.md",
      },
      form: {
        description: "Membuat form pemilihan playbook mandiri dalam format Markdown atau YAML.",
        created: (path) => `Form pemilihan ditulis ke ${path}`,
      },
      init: {
        description:
          "Mengompilasi docs/guide/*_GUIDE.md, AGENTS.md di root, dan .playbook/manifest.json.",
        compiled: (count, outDir) => `Berhasil mengompilasi ${count} file guide ke ${outDir}.`,
        dryRunHeader: "Pratinjau dry-run modul dan file yang akan ditulis:",
      },
      update: {
        description:
          "Mengompilasi ulang docs/guide/*_GUIDE.md dari katalog terbaru tanpa menyentuh AGENTS.md atau docs/spec/.",
        updated: (count, outDir) => `Berhasil memperbarui ${count} file guide di ${outDir}.`,
        untouchedNote: "AGENTS.md dan docs/spec/ tidak diubah.",
      },
      reconfigure: {
        description:
          "Mengubah modul, cherry-pick, bahasa, atau menaikkan Base Level secara non-destruktif.",
        levelUpgraded: (fromLevel, toLevel) =>
          `Base Level dinaikkan dari ${fromLevel} ke ${toLevel} (file docs/spec/ yang ada tetap aman).`,
        recompiled: (count, outDir) => `Berhasil mengompilasi ulang ${count} file guide di ${outDir}.`,
      },
      list: {
        description: "Menampilkan daftar disiplin, level, cherry-pick, preset, atau modul.",
        disciplinesHeader: "Disiplin",
        levelsHeader: "Level Mengikat",
        cherryPicksHeader: "Kemampuan Cherry-Pick",
        presetsHeader: "Preset",
        modulesHeader: "Modul",
      },
      validate: {
        description: "Memvalidasi seluruh modul, registri disiplin, cherry-pick, dan preset.",
        passed: (moduleCount, presetCount) =>
          `Katalog valid: ${moduleCount} modul dan ${presetCount} preset terverifikasi tanpa galat.`,
        failed: (errorCount) => `Validasi katalog gagal dengan ${errorCount} galat.`,
      },
    },
    wizard: {
      selectDiscipline: "Pilih disiplin utama",
      selectLevel: "Pilih Base Level proyek (L1-L4)",
      selectMode: "Pilih mode arsitektur",
      selectExposure: "Pilih profil paparan pengguna",
      selectCherryPicks: "Pilih kemampuan cherry-pick opsional (jika perlu)",
      selectDomains: "Pilih domain aktif yang akan dikompilasi",
      selectGroupSingle: (groupTitle) => `Pilih ${groupTitle}`,
      selectGroupMulti: (groupTitle) => `Pilih ${groupTitle} (boleh lebih dari satu)`,
      outDirPrompt: "Direktori output untuk file *_GUIDE.md",
      specDirPrompt: "Direktori dokumen SPEC proyek",
      confirmProceed: "Lanjutkan menulis file?",
      incompatibleSuffix: (reason) => `(tidak kompatibel: ${reason})`,
    },
    guide: {
      compiledBanner: (domainLabel) => `PANDUAN INSTRUKSI AI: ${domainLabel}`,
      generatedBy: (version) => `Dihasilkan oleh specforge v${version}`,
      profileLabel: "Profil",
      levelLabel: "Base Level",
      cherryPicksLabel: "Cherry-Pick",
      presetLabel: "Preset",
      activeModulesLabel: "Modul Aktif",
      pairedSpecLabel: "SPEC Pasangan",
      pairedSpecNone: "Tidak ada (murni panduan eksekusi)",
      checklistHeading: "Checklist Validasi",
      aiExecutionNote:
        "Patuhi setiap aturan di bawah selama implementasi. Jika ada konflik dengan dokumen SPEC proyek, SPEC selalu menang atas GUIDE.",
    },
  },
};

export function getMessages(lang: Lang = DEFAULT_LANG): CliMessages {
  return MESSAGES[lang];
}
