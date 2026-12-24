import { createOpenAiJsonClient } from '../ai/openai-client.js';
import { parseStrictArgs } from '../cli/args.js';
import {
  resolveAiLlmConfig,
  resolveDataDir,
  resolveServerBindConfig,
} from '../config/env.js';
import { CodexEvaluator } from '../evaluation/codex-evaluator.js';
import { GenerationCoordinator } from '../editions/generate-edition.js';
import { DailyScheduler } from '../editions/scheduler.js';
import { RadarStore } from '../storage/store.js';
import { createRadarHttpServer } from './http.js';

const SERVER_USAGE = [
  '用法: node dist/server/main.js [选项]',
  '选项:',
  '  --port <port>            监听端口（默认 4325）',
  '  --host <host>            监听回环地址（默认 127.0.0.1）',
  '  --data-dir <dir>         仓外数据目录',
  '  --ai-env <path>          ai.env 路径（权限须为 600）',
  '  --no-startup-generate    跳过启动补生成',
  '  -h, --help               显示帮助',
].join('\n');

interface CliFlags {
  port?: number;
  host?: string;
  dataDir?: string;
  aiEnvPath?: string;
  skipStartupGenerate: boolean;
  help: boolean;
}

function parseFlags(argv: string[]): CliFlags {
  const parsed = parseStrictArgs(argv, {
    valueFlags: new Set(['--port', '--host', '--data-dir', '--ai-env']),
    booleanFlags: new Set(['--no-startup-generate']),
  });
  return {
    port: parsed.values['--port'] !== undefined ? Number(parsed.values['--port']) : undefined,
    host: parsed.values['--host'],
    dataDir: parsed.values['--data-dir'],
    aiEnvPath: parsed.values['--ai-env'],
    skipStartupGenerate:
      process.env.AI_RADAR_SKIP_STARTUP_GENERATE === '1' ||
      parsed.booleans.has('--no-startup-generate'),
    help: parsed.help,
  };
}

async function main(): Promise<void> {
  const flags = parseFlags(process.argv.slice(2));
  if (flags.help) {
    console.log(SERVER_USAGE);
    return;
  }

  const dataDir = resolveDataDir(flags.dataDir);
  const bind = resolveServerBindConfig({ host: flags.host, port: flags.port });
  const llmConfig = resolveAiLlmConfig({ aiEnvPath: flags.aiEnvPath, dataDir });
  const llm = llmConfig ? createOpenAiJsonClient(llmConfig) : undefined;

  const store = new RadarStore(dataDir);
  await store.init();

  const coordinator = new GenerationCoordinator({ store, llm });
  const evaluator = new CodexEvaluator();
  const scheduler = new DailyScheduler(store, coordinator);

  const server = createRadarHttpServer({
    store,
    coordinator,
    evaluator,
    llmConfigured: Boolean(llm),
  });

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(bind.port, bind.host, () => {
      server.off('error', rejectListen);
      resolveListen();
    });
  });

  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : bind.port;
  console.log(
    `AI Radar 已启动: http://${bind.host}:${actualPort}/ (数据目录: ${dataDir} · 模式: ${
      llm ? `AI(${llm.id})` : '纯规则兜底'
    })`,
  );

  scheduler.start();

  if (!flags.skipStartupGenerate) {
    void coordinator.ensureStartupCatchup().catch((err) => {
      console.error('启动补生成失败:', err instanceof Error ? err.message : String(err));
    });
  }

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    scheduler.stop();
    evaluator.terminateActive();
    server.closeAllConnections();
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 2000).unref();
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('启动 AI Radar 失败:', error instanceof Error ? error.message : String(error));
  process.exit(1);
});
