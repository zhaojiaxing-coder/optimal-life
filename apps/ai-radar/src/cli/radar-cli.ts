import { createOpenAiJsonClient } from '../ai/openai-client.js';
import { parseStrictArgs } from './args.js';
import { resolveAiLlmConfig, resolveDataDir } from '../config/env.js';
import { formatLocalDate } from '../domain/sanitize.js';
import { GenerationCoordinator } from '../editions/generate-edition.js';
import { RadarStore } from '../storage/store.js';

const CLI_USAGE = [
  '用法: node dist/cli/radar-cli.js [generate|status] [选项]',
  '选项:',
  '  --data-dir <dir>         仓外数据目录',
  '  --ai-env <path>          ai.env 路径（权限须为 600）',
  '  --date <YYYY-MM-DD>      指定生成日期（默认当日）',
  '  --rules-only             仅使用纯规则筛选，不调用模型',
  '  -h, --help               显示帮助',
].join('\n');

function parseCliArgs(argv: string[]): {
  command: string;
  dataDir?: string;
  aiEnvPath?: string;
  date?: string;
  rulesOnly: boolean;
  help: boolean;
} {
  const parsed = parseStrictArgs(argv, {
    allowCommand: true,
    valueFlags: new Set(['--data-dir', '--ai-env', '--date']),
    booleanFlags: new Set(['--rules-only']),
  });
  const command = parsed.command ?? 'generate';
  if (command !== 'generate' && command !== 'status') {
    throw new Error(`未知子命令: ${command}（支持 generate | status）`);
  }
  return {
    command,
    dataDir: parsed.values['--data-dir'],
    aiEnvPath: parsed.values['--ai-env'],
    date: parsed.values['--date'],
    rulesOnly: parsed.booleans.has('--rules-only'),
    help: parsed.help,
  };
}

async function main(): Promise<void> {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(CLI_USAGE);
    return;
  }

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
