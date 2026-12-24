import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { instruction } from './ranking';

export type ReasoningEffort = 'none' | 'low' | 'medium' | 'high' | 'max';

export interface LlmConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  effort: ReasoningEffort;
  timeoutMs?: number;
}

export interface ScreeningModel {
  readonly id: string;
  infer(data: unknown, retry?: boolean): Promise<unknown>;
  close(): void;
}

export const DEFAULT_BASE_URL = 'https://api.deepseek.com/v1';
export const DEFAULT_MODEL = 'deepseek-flash';
export const DEFAULT_EFFORT: ReasoningEffort = 'low';

const EFFORTS = new Set<ReasoningEffort>(['none', 'low', 'medium', 'high', 'max']);
const MAX_RESPONSE_BYTES = 1024 * 1024;

export class LlmError extends Error {
  readonly status?: number;
  readonly fatal: boolean;
  readonly retryAfter?: string;

  constructor(
    message: string,
    options: { status?: number; fatal: boolean; retryAfter?: string } = { fatal: false },
  ) {
    super(message);
    this.name = 'LlmError';
    this.status = options.status;
    this.fatal = options.fatal;
    this.retryAfter = options.retryAfter;
  }
}

function readAiEnv(root?: string): Record<string, string> {
  if (!root) return {};
  const file = join(root, 'ai.env');
  let stat;
  try {
    stat = lstatSync(file);
  } catch {
    return {};
  }
  // Reject symlinks and non-regular files to keep credentials bounded to the local data root.
  if (!stat.isFile()) return {};
  const entries: Record<string, string> = {};
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    entries[key] = value;
  }
  return entries;
}

export function resolveLlmConfig(
  root?: string,
  env: NodeJS.ProcessEnv = process.env,
): LlmConfig | undefined {
  const file = readAiEnv(root);
  const apiKey = (
    env.OPTIMAL_LIFE_AI_API_KEY ||
    env.DEEPSEEK_API_KEY ||
    file.OPTIMAL_LIFE_AI_API_KEY ||
    file.DEEPSEEK_API_KEY ||
    ''
  ).trim();
  if (!apiKey) return undefined;

  const baseUrl = (
    env.OPTIMAL_LIFE_AI_BASE_URL ||
    env.DEEPSEEK_BASE_URL ||
    file.OPTIMAL_LIFE_AI_BASE_URL ||
    file.DEEPSEEK_BASE_URL ||
    DEFAULT_BASE_URL
  ).trim();
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new Error('外部模型接口地址无效');
  }
  const isLoopback = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  if (parsed.protocol !== 'https:' && !(isLoopback && parsed.protocol === 'http:')) {
    throw new Error('外部模型接口仅支持 HTTPS 或本机回环地址');
  }

  const model = (
    env.OPTIMAL_LIFE_AI_MODEL ||
    env.DEEPSEEK_MODEL ||
    file.OPTIMAL_LIFE_AI_MODEL ||
    file.DEEPSEEK_MODEL ||
    DEFAULT_MODEL
  ).trim();
  if (!model) throw new Error('外部模型名称不能为空');

  const effort = (
    env.OPTIMAL_LIFE_AI_EFFORT ||
    file.OPTIMAL_LIFE_AI_EFFORT ||
    DEFAULT_EFFORT
  ).trim();
  if (!EFFORTS.has(effort as ReasoningEffort)) {
    throw new Error('无效推理档位，可选 none | low | medium | high | max');
  }

  return {
    apiKey,
    baseUrl: baseUrl.replace(/\/+$/, ''),
    model,
    effort: effort as ReasoningEffort,
  };
}

export function createLlmClient(config: LlmConfig): ScreeningModel {
  const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const timeoutMs = config.timeoutMs ?? 60_000;
  return {
    id: `${config.model}@${config.effort}`,
    async infer(data: unknown, retry = false) {
      const messages = [
        {
          role: 'system',
          content:
            instruction +
            (retry
              ? ' 请先选一个 id，直接复制该 id 下的 anchor 字段，绝对不要复制 text 字段。再次确认 evidence 和 anchor 来自同一行。'
              : ''),
        },
        { role: 'user', content: JSON.stringify(data).replaceAll('<', '\\u003c') },
      ];
      const body: Record<string, unknown> = {
        model: config.model,
        messages,
        response_format: { type: 'json_object' },
        max_tokens: 2048,
      };
      if (config.effort === 'none') {
        body.reasoning_effort = 'none';
        body.thinking = { type: 'disabled' };
      } else {
        body.reasoning_effort = config.effort;
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!res.ok) {
        const rawText = await res.text().catch(() => '');
        const safeHint = rawText.replaceAll(config.apiKey, '[REDACTED]').replace(/\s+/g, ' ').trim().slice(0, 160);
        const fatal = res.status === 401 || res.status === 402 || res.status === 403 || res.status === 404;
        throw new LlmError(
          `外部模型请求失败 (HTTP ${res.status})${safeHint ? ': ' + safeHint : ''}`,
          {
            status: res.status,
            fatal,
            retryAfter: res.headers.get('retry-after') ?? undefined,
          },
        );
      }

      const contentLength = Number(res.headers.get('content-length') ?? '0');
      if (Number.isFinite(contentLength) && contentLength > MAX_RESPONSE_BYTES) {
        throw new LlmError('外部模型响应体过大', { fatal: false });
      }
      const rawPayload = await res.text();
      if (Buffer.byteLength(rawPayload, 'utf8') > MAX_RESPONSE_BYTES) {
        throw new LlmError('外部模型响应体过大', { fatal: false });
      }
      let payload: { choices?: { message?: { content?: unknown } }[] };
      try {
        payload = JSON.parse(rawPayload) as {
          choices?: { message?: { content?: unknown } }[];
        };
      } catch {
        throw new LlmError('外部模型返回响应不是合法 JSON', { fatal: false });
      }
      const content = payload.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) {
        throw new LlmError('模型未返回有效文本', { fatal: false });
      }
      const cleaned = content.trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
      try {
        return JSON.parse(cleaned);
      } catch {
        throw new LlmError('模型返回内容不是合法 JSON', { fatal: false });
      }
    },
    close() {},
  };
}
