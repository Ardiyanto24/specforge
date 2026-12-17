import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Command } from "commander";
import { runForm } from "./commands/form.js";
import { runInit } from "./commands/init.js";
import { runKickoff } from "./commands/kickoff.js";
import { runList } from "./commands/list.js";
import { runReconfigure } from "./commands/reconfigure.js";
import { runStart } from "./commands/start.js";
import { runUpdate } from "./commands/update.js";
import { runValidate } from "./commands/validate.js";
import { DEFAULT_LANG, getMessages } from "./core/i18n.js";
import { readPackageVersion } from "./core/paths.js";
import { defaultIO, error, type CommandIO } from "./ui/format.js";

function collectValues(value: string, previous: string[]): string[] {
  return [...previous, value];
}

export function createProgram(io: CommandIO = defaultIO): Command {
  const messages = getMessages(DEFAULT_LANG);
  const program = new Command();

  program
    .name("specforge")
    .description(messages.cli.description)
    .version(readPackageVersion())
    .option("--lang <lang>", messages.cli.langOption);

  program
    .command("start")
    .description(messages.commands.start.description)
    .option("--force", "Overwrite existing .playbook/DISCOVERY_GUIDE.md")
    .option("--catalog <dir>", "Override catalog root directory")
    .action((opts, cmd: Command) => {
      const globals = cmd.optsWithGlobals<{ lang?: string }>();
      const code = runStart({
        lang: globals.lang,
        force: opts.force,
        catalogDir: opts.catalog,
        io,
      });
      process.exitCode = code;
    });

  program
    .command("kickoff")
    .description(messages.commands.kickoff.description)
    .option("--profile <path>", "Path to profile YAML (default: .playbook/profile.yaml)")
    .option("--discipline <id>", "Override primary discipline ID")
    .option("--level <level>", "Override Base Level (L1 | L2 | L3 | L4)")
    .option("--mode <mode>", "Override architecture mode")
    .option("--exposure <exposure>", "Override user exposure profile (L3+)")
    .option(
      "--cherry-pick <id>",
      "Enable cherry-pick capability (repeatable or comma-separated)",
      collectValues,
      [],
    )
    .option("-p, --preset <id>", "Pre-fill kickoff from a preset ID")
    .option("-d, --domains <csv>", "Comma-separated active domains")
    .option("--guide-out <dir>", "Default guide output folder written into forms")
    .option("--spec-dir <dir>", "Target directory for SPEC templates")
    .option("--checklist-only", "Only write .playbook/SPEC_CHECKLIST.md")
    .option("--no-spec-templates", "Skip scaffolding docs/spec/ templates")
    .option("--force", "Overwrite existing kickoff files")
    .option("--catalog <dir>", "Override catalog root directory")
    .action((opts, cmd: Command) => {
      const globals = cmd.optsWithGlobals<{ lang?: string }>();
      const code = runKickoff({
        profile: opts.profile,
        discipline: opts.discipline,
        level: opts.level,
        mode: opts.mode,
        exposure: opts.exposure,
        cherryPick: opts.cherryPick,
        preset: opts.preset,
        domains: opts.domains,
        guideOut: opts.guideOut,
        specDir: opts.specDir,
        lang: globals.lang,
        checklistOnly: opts.checklistOnly,
        noSpecTemplates: opts.specTemplates === false,
        force: opts.force,
        catalogDir: opts.catalog,
        io,
      });
      process.exitCode = code;
    });

  program
    .command("form")
    .description(messages.commands.form.description)
    .option("-f, --format <format>", "Form format: md, yaml, or web", "md")
    .option("--profile <path>", "Filter form using a profile YAML")
    .option("--discipline <id>", "Filter form by discipline ID")
    .option("--level <level>", "Filter form by Base Level (L1 | L2 | L3 | L4)")
    .option(
      "--cherry-pick <id>",
      "Include cherry-pick capability (repeatable or comma-separated)",
      collectValues,
      [],
    )
    .option("-p, --preset <id>", "Pre-fill form checkboxes from a preset")
    .option("-o, --out <path>", "Output file path")
    .option("--guide-out <dir>", "Default guide output folder written into the form")
    .option("--spec-dir <dir>", "Default SPEC folder written into the form")
    .option("--force", "Overwrite existing form file")
    .option("--catalog <dir>", "Override catalog root directory")
    .action((opts, cmd: Command) => {
      const globals = cmd.optsWithGlobals<{ lang?: string }>();
      const code = runForm({
        format: opts.format,
        profile: opts.profile,
        discipline: opts.discipline,
        level: opts.level,
        cherryPick: opts.cherryPick,
        preset: opts.preset,
        out: opts.out,
        guideOut: opts.guideOut,
        specDir: opts.specDir,
        lang: globals.lang,
        force: opts.force,
        catalogDir: opts.catalog,
        io,
      });
      process.exitCode = code;
    });

  program
    .command("init")
    .description(messages.commands.init.description)
    .option("-c, --config <path>", "Initialize from PLAYBOOK_FORM.md or playbook.form.yaml")
    .option("--profile <path>", "Load project profile from YAML (default: .playbook/profile.yaml)")
    .option("-p, --preset <id>", "Use a predefined preset")
    .option("--discipline <id>", "Primary discipline ID")
    .option("--level <level>", "Base Level (L1 | L2 | L3 | L4)")
    .option("--mode <mode>", "Architecture mode")
    .option("--exposure <exposure>", "Exposure profile (L3+)")
    .option(
      "--cherry-pick <id>",
      "Enable cherry-pick capability (repeatable or comma-separated)",
      collectValues,
      [],
    )
    .option("-d, --domains <csv>", "Comma-separated active domains")
    .option("-m, --modules <csv>", "Comma-separated module IDs to select")
    .option("-o, --out <dir>", "Output directory for compiled guides")
    .option("--spec-dir <dir>", "Directory of project SPEC documents")
    .option("-y, --yes", "Run non-interactively without prompts")
    .option("--dry-run", "Validate and preview output without writing files")
    .option("--force-agents", "Overwrite existing AGENTS.md")
    .option("--catalog <dir>", "Override catalog root directory")
    .action(async (opts, cmd: Command) => {
      const globals = cmd.optsWithGlobals<{ lang?: string }>();
      const code = await runInit({
        config: opts.config,
        profile: opts.profile,
        preset: opts.preset,
        discipline: opts.discipline,
        level: opts.level,
        mode: opts.mode,
        exposure: opts.exposure,
        cherryPick: opts.cherryPick,
        domains: opts.domains,
        modules: opts.modules,
        out: opts.out,
        specDir: opts.specDir,
        lang: globals.lang,
        yes: opts.yes,
        dryRun: opts.dryRun,
        forceAgents: opts.forceAgents,
        catalogDir: opts.catalog,
        io,
      });
      process.exitCode = code;
    });

  program
    .command("update")
    .description(messages.commands.update.description)
    .option("--catalog <dir>", "Override catalog root directory")
    .action((opts, cmd: Command) => {
      const globals = cmd.optsWithGlobals<{ lang?: string }>();
      const code = runUpdate({
        lang: globals.lang,
        catalogDir: opts.catalog,
        io,
      });
      process.exitCode = code;
    });

  program
    .command("reconfigure")
    .description(messages.commands.reconfigure.description)
    .option("--add <csv>", "Comma-separated module IDs to add")
    .option("--remove <csv>", "Comma-separated module IDs to remove")
    .option("-d, --domains <csv>", "Comma-separated active domains")
    .option("--discipline <id>", "Target discipline ID to update")
    .option("--level <level>", "Change or upgrade Base Level (L1 | L2 | L3 | L4)")
    .option("--mode <mode>", "Update architecture mode")
    .option("--exposure <exposure>", "Update exposure profile (L3+)")
    .option(
      "--cherry-pick <id>",
      "Toggle cherry-pick capability (repeatable or comma-separated; prefix '-' to remove)",
      collectValues,
      [],
    )
    .option(
      "--remove-cherry-pick <id>",
      "Remove cherry-pick capability (repeatable or comma-separated)",
      collectValues,
      [],
    )
    .option("-o, --out <dir>", "Update guide output directory")
    .option("--spec-dir <dir>", "Update SPEC directory")
    .option("-y, --yes", "Run non-interactively without prompts")
    .option("--force-agents", "Regenerate AGENTS.md instead of preserving existing file")
    .option("--catalog <dir>", "Override catalog root directory")
    .action(async (opts, cmd: Command) => {
      const globals = cmd.optsWithGlobals<{ lang?: string }>();
      const code = await runReconfigure({
        add: opts.add,
        remove: opts.remove,
        domains: opts.domains,
        discipline: opts.discipline,
        level: opts.level,
        mode: opts.mode,
        exposure: opts.exposure,
        cherryPick: opts.cherryPick,
        removeCherryPick: opts.removeCherryPick,
        out: opts.out,
        specDir: opts.specDir,
        lang: globals.lang,
        yes: opts.yes,
        forceAgents: opts.forceAgents,
        catalogDir: opts.catalog,
        io,
      });
      process.exitCode = code;
    });

  program
    .command("list")
    .description(messages.commands.list.description)
    .option("--discipline <id>", "Filter by discipline ID")
    .option("--level <level>", "Filter by Base Level (L1 | L2 | L3 | L4)")
    .option("-d, --domain <domain>", "Filter modules by domain or bridge")
    .option("--presets", "List presets only")
    .option("--json", "Output machine-readable JSON")
    .option("--catalog <dir>", "Override catalog root directory")
    .action((opts, cmd: Command) => {
      const globals = cmd.optsWithGlobals<{ lang?: string }>();
      const code = runList({
        discipline: opts.discipline,
        level: opts.level,
        domain: opts.domain,
        presets: opts.presets,
        lang: globals.lang,
        json: opts.json,
        catalogDir: opts.catalog,
        io,
      });
      process.exitCode = code;
    });

  program
    .command("validate")
    .description(messages.commands.validate.description)
    .option("--json", "Output machine-readable JSON")
    .option("--catalog <dir>", "Override catalog root directory")
    .action((opts, cmd: Command) => {
      const globals = cmd.optsWithGlobals<{ lang?: string }>();
      const code = runValidate({
        lang: globals.lang,
        json: opts.json,
        catalogDir: opts.catalog,
        io,
      });
      process.exitCode = code;
    });

  return program;
}

export async function runCli(
  argv: string[] = process.argv,
  io: CommandIO = defaultIO,
): Promise<void> {
  const program = createProgram(io);
  await program.parseAsync(argv);
}

function isDirectEntry(): boolean {
  if (!process.argv[1]) {
    return false;
  }
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (isDirectEntry()) {
  runCli().catch((err) => {
    defaultIO.stderr(error(err instanceof Error ? err.message : String(err)));
    process.exitCode = 1;
  });
}
