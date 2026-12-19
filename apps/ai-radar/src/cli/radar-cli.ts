import { createOpenAiJsonClient } from '../ai/openai-client.js';
import { resolveAiLlmConfig, resolveDataDir } from '../config/env.js';
import { formatLocalDate } from '../domain/sanitize.js';
import { GenerationCoordinator } from '../editions/generate-edition.js';
import { RadarStore } from '../storage/store.js';

function parseCliArgs(argv: string[]): {
  command: string;
  dataDir?: string;
  aiEnvPath?: string;
  date?: string;
  rulesOnly: boolean;
} {
  const command = argv[0] && !argv[0].startsWith('-') ? argv[0] : 'generate';
  let dataDir: string | undefined;
  let aiEnvPath: string | undefined;
  let date: string | undefined;
  let rulesOnly = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--data-dir' && next) {
      dataDir = next;
      i += 1;
    } else if (arg === '--ai-env' && next) {
      aiEnvPath = next;
      i += 1;
    } else if (arg === '--date' && next) {
      date = next;
      i += 1;
    } else if (arg === '--rules-only') {
      rulesOnly = true;
    }
  }
  return { command, dataDir, aiEnvPath, date, rulesOnly };
}

async function main(): Promise<void> {
  const opts = parseCliArgs(process.argv.slice(2));
  const dataDir = resolveDataDir(opts.dataDir);
  const store = new RadarStore(dataDir);
  await store.init();

  if (opts.command === 'status') {
    const dates = await store.listEditionDates();
    const latestRun = await store.getLatestRun();
    const favorites = await store.favorites.list();
    console.log(
      JSON.stringify(
        {
          dataDir,
          editionDates: dates,
          latestEditionDate: dates[0] ?? null,
          favoritesCount: favorites.length,
          latestRun: latestRun ?? null,
        },
        null,
        2,
      ),
    );
    return;
  }

  const llmConfig = opts.rulesOnly
    ? undefined
    : resolveAiLlmConfig({ aiEnvPath: opts.aiEnvPath, dataDir });
  const llm = llmConfig ? createOpenAiJsonClient(llmConfig) : undefined;
  const coordinator = new GenerationCoordinator({ store, llm });

  const targetDate = opts.date ?? formatLocalDate();
  const result = await coordinator.triggerRun({
    date: targetDate,
    trigger: 'cli',
    mode: opts.rulesOnly ? 'rules_only' : 'auto',
  });

  if (!result.accepted) {
    console.error(result.reason);
    process.exit(1);
  }

  console.log(
    JSON.stringify(
      {
        status: result.run.status,
        date: result.run.date,
        latestRealEditionDate: result.run.latestRealEditionDate ?? null,
        message: result.run.message,
        selectedCount: result.edition?.items.length ?? 0,
        failedSources: result.run.failedSources.map((s) => ({ id: s.id, error: s.error })),
      },
      null,
      2,
    ),
  );
  if (result.run.status === 'failed') {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
