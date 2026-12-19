import { createOpenAiJsonClient } from '../ai/openai-client.js';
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

interface CliFlags {
  port?: number;
  host?: string;
  dataDir?: string;
  aiEnvPath?: string;
  skipStartupGenerate: boolean;
}

function parseFlags(argv: string[]): CliFlags {
  const flags: CliFlags = {
    skipStartupGenerate: process.env.AI_RADAR_SKIP_STARTUP_GENERATE === '1',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--port' && next) {
      flags.port = Number(next);
      i += 1;
    } else if (arg === '--host' && next) {
      flags.host = next;
      i += 1;
    } else if (arg === '--data-dir' && next) {
      flags.dataDir = next;
      i += 1;
    } else if (arg === '--ai-env' && next) {
      flags.aiEnvPath = next;
      i += 1;
    } else if (arg === '--no-startup-generate') {
      flags.skipStartupGenerate = true;
    }
  }
  return flags;
}

async function main(): Promise<void> {
  const flags = parseFlags(process.argv.slice(2));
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

  const shutdown = () => {
    scheduler.stop();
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
