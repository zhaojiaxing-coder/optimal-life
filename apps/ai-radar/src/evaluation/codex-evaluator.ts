import { spawn } from 'node:child_process';
import { accessSync, constants, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { EvaluationRecord, RadarItem } from '../domain/schemas.js';
import { normalizeText, redactSecrets } from '../domain/sanitize.js';
import { buildCodexReadonlyEnvelope, buildEvaluationPrompt } from './prompt-builder.js';

export interface CodexEvaluatorOptions {
  codexBin?: string;
  timeoutMs?: number;
}

const CODEX_SAFE_ENV_KEYS = [
  'PATH',
  'HOME',
  'USER',
  'LOGNAME',
  'LANG',
  'LC_ALL',
  'LC_CTYPE',
  'TMPDIR',
  'TEMP',
  'TMP',
  'TERM',
  'CODEX_HOME',
  'SSL_CERT_FILE',
  'SSL_CERT_DIR',
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'NO_PROXY',
  'http_proxy',
  'https_proxy',
  'no_proxy',
] as const;

export function buildCodexSafeEnv(
  sourceEnv: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const clean: NodeJS.ProcessEnv = {};
  for (const key of CODEX_SAFE_ENV_KEYS) {
    const val = sourceEnv[key];
    if (typeof val === 'string' && val.length > 0) {
      clean[key] = val;
    }
  }
  return clean;
}

export function isCodexCliAvailable(codexBin = process.env.AI_RADAR_CODEX_BIN || 'codex'): boolean {
  const paths = codexBin.includes('/') ? [codexBin]
    : (process.env.PATH ?? '').split(delimiter).filter(Boolean).map(dir => join(dir, codexBin));
  return paths.some(path => {
    try {
      accessSync(path, constants.X_OK);
      return statSync(path).isFile();
    } catch {
      return false;
    }
  });
}

export function buildCodexReadonlyArgs(isolatedDir: string, outputFile: string): string[] {
  return [
    'exec',
    '-s',
    'read-only',
    '--disable',
    'hooks',
    '--disable',
    'shell_tool',
    '--disable',
    'unified_exec',
    '--disable',
    'apps',
    '--disable',
    'plugins',
    '--disable',
    'multi_agent',
    '--disable',
    'browser_use',
    '--disable',
    'computer_use',
    '--ignore-rules',
    '--ignore-user-config',
    '-c',
    'web_search="disabled"',
    '-c',
    'approval_policy="never"',
    '-c',
    'mcp_servers={}',
    '--ephemeral',
    '--skip-git-repo-check',
    '-C',
    isolatedDir,
    '-o',
    outputFile,
    '-',
  ];
}

export class CodexEvaluator {
  private readonly codexBin: string;
  private readonly timeoutMs: number;
  private readonly runningItems = new Set<string>();

  constructor(options: CodexEvaluatorOptions = {}) {
    this.codexBin = (options.codexBin ?? process.env.AI_RADAR_CODEX_BIN ?? 'codex').trim() || 'codex';
    const rawTimeout =
      options.timeoutMs ??
      (process.env.AI_RADAR_EVAL_TIMEOUT_MS ? Number(process.env.AI_RADAR_EVAL_TIMEOUT_MS) : 90_000);
    this.timeoutMs = Number.isFinite(rawTimeout) && rawTimeout >= 500 ? Math.min(rawTimeout, 300_000) : 90_000;
  }

  isRunning(itemId: string): boolean {
    return this.runningItems.has(itemId);
  }

  checkAvailable(): boolean {
    return isCodexCliAvailable(this.codexBin);
  }

  async evaluateItem(item: RadarItem, editionDate: string, baseline?: string): Promise<EvaluationRecord> {
    if (this.runningItems.has(item.itemId)) {
      throw new Error('该条目正在评估中，请稍候。');
    }
    this.runningItems.add(item.itemId);

    const prompt = buildEvaluationPrompt(item, baseline);
    const envelope = buildCodexReadonlyEnvelope(prompt);
    const evalId = `eval_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const started = Date.now();
    const isolatedDir = mkdtempSync(join(tmpdir(), 'ai-radar-eval-'));
    const outputFile = join(isolatedDir, 'last-message.txt');

    try {
      const args = buildCodexReadonlyArgs(isolatedDir, outputFile);
      const outcome = await this.spawnCodex(args, envelope);
      const durationMs = Date.now() - started;

      if (outcome.kind === 'unavailable') {
        return {
          evalId,
          itemId: item.itemId,
          editionDate,
          createdAt: new Date().toISOString(),
          status: 'unavailable',
          agent: 'codex-readonly',
          prompt,
          error: outcome.error,
          durationMs,
        };
      }

      if (outcome.kind === 'timeout') {
        return {
          evalId,
          itemId: item.itemId,
          editionDate,
          createdAt: new Date().toISOString(),
          status: 'timeout',
          agent: 'codex-readonly',
          prompt,
          error: outcome.error,
          durationMs,
        };
      }

      if (outcome.kind === 'error') {
        return {
          evalId,
          itemId: item.itemId,
          editionDate,
          createdAt: new Date().toISOString(),
          status: 'error',
          agent: 'codex-readonly',
          prompt,
          error: outcome.error,
          durationMs,
        };
      }

      return {
        evalId,
        itemId: item.itemId,
        editionDate,
        createdAt: new Date().toISOString(),
        status: 'completed',
        agent: 'codex-readonly',
        prompt,
        output: outcome.output,
        durationMs,
      };
    } finally {
      this.runningItems.delete(item.itemId);
      rmSync(isolatedDir, { recursive: true, force: true });
    }
  }

  private spawnCodex(
    args: string[],
    stdinPayload: string,
  ): Promise<
    | { kind: 'ok'; output: string }
    | { kind: 'unavailable'; error: string }
    | { kind: 'timeout'; error: string }
    | { kind: 'error'; error: string }
  > {
    const outputFile = args[args.indexOf('-o') + 1] ?? '';

    return new Promise((resolve) => {
      let settled = false;
      const finish = (
        result:
          | { kind: 'ok'; output: string }
          | { kind: 'unavailable'; error: string }
          | { kind: 'timeout'; error: string }
          | { kind: 'error'; error: string },
      ) => {
        if (settled) return;
        settled = true;
        resolve(result);
      };

      const child = spawn(this.codexBin, args, {
        shell: false,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: buildCodexSafeEnv(process.env),
      });

      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGTERM');
        setTimeout(() => {
          if (child.exitCode === null && child.signalCode === null) {
            child.kill('SIGKILL');
          }
          child.stdout.destroy();
          child.stderr.destroy();
        }, 1000).unref();
      }, this.timeoutMs);

      child.stdout.on('data', (chunk: Buffer) => {
        if (stdout.length < 64_000) stdout += chunk.toString('utf8');
      });
      child.stderr.on('data', (chunk: Buffer) => {
        if (stderr.length < 16_000) stderr += chunk.toString('utf8');
      });

      child.on('error', (err: NodeJS.ErrnoException) => {
        clearTimeout(timer);
        if (err.code === 'ENOENT') {
          finish({
            kind: 'unavailable',
            error: '本机未检测到可用 codex CLI，可点击「复制评估提示词」交给其他 Agent。',
          });
        } else {
          finish({
            kind: 'error',
            error: normalizeText(redactSecrets(err.message), 400),
          });
        }
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        if (timedOut) {
          finish({
            kind: 'timeout',
            error: `本地 Codex 只读评估超时（>${Math.round(this.timeoutMs / 1000)}s），已中止进程。可复制下方同一份提示词手动评估。`,
          });
          return;
        }
        if (code !== 0) {
          const detail = normalizeText(redactSecrets(stderr || stdout || `退出码 ${String(code)}`), 360);
          finish({
            kind: 'error',
            error: `Codex 执行失败（${detail}），未生成评估结果。可复制提示词手动运行。`,
          });
          return;
        }

        let fileMessage = '';
        try {
          if (outputFile) {
            fileMessage = readFileSync(outputFile, 'utf8').trim();
          }
        } catch {
          fileMessage = '';
        }
        const finalOutput = (fileMessage || stdout).trim();
        if (!finalOutput) {
          finish({
            kind: 'error',
            error: 'Codex 未返回有效评估文本（输出为空），请复制提示词手动排查或重试。',
          });
          return;
        }

        finish({
          kind: 'ok',
          output: finalOutput.slice(0, 23_500),
        });
      });

      // A CLI that exits before consuming stdin reports its failure via error/close.
      child.stdin.on('error', () => child.stdin.destroy());
      child.stdin.end(stdinPayload, 'utf8');
    });
  }
}
