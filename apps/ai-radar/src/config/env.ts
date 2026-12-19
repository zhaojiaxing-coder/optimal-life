import { lstatSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export type ReasoningEffort = 'none' | 'low' | 'medium' | 'high' | 'max';

export interface AiLlmConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  effort?: ReasoningEffort;
  timeoutMs: number;
}

export interface ServerBindConfig {
  host: string;
  port: number;
}

const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost']);
const EFFORTS = new Set<ReasoningEffort>(['none', 'low', 'medium', 'high', 'max']);

export const DEFAULT_PORT = 4325;
export const DEFAULT_HOST = '127.0.0.1';
export const DEFAULT_BASE_URL = 'https://api.deepseek.com/v1';
export const DEFAULT_MODEL = 'deepseek-flash';

export function resolveDataDir(override?: string, env: NodeJS.ProcessEnv = process.env): string {
  const candidate = (override ?? env.AI_RADAR_DATA_DIR ?? '').trim();
  if (candidate) {
    return resolve(candidate);
  }
  const home = homedir();
  if (process.platform === 'darwin') {
    return join(home, 'Library', 'Application Support', 'Optimal Life AI Radar');
  }
  const xdg = (env.XDG_DATA_HOME ?? '').trim();
  return join(xdg || join(home, '.local', 'share'), 'optimal-life-ai-radar');
}

export function resolveServerBindConfig(
  overrides: { host?: string; port?: number } = {},
  env: NodeJS.ProcessEnv = process.env,
): ServerBindConfig {
  const host = (overrides.host ?? env.AI_RADAR_HOST ?? DEFAULT_HOST).trim();
  if (!LOOPBACK_HOSTS.has(host)) {
    throw new Error(`AI Radar 仅允许绑定本机回环地址，拒绝非回环 Host: ${host}`);
  }

  const rawPort = overrides.port ?? (env.AI_RADAR_PORT ? Number(env.AI_RADAR_PORT) : DEFAULT_PORT);
  if (!Number.isInteger(rawPort) || rawPort < 0 || rawPort > 65535) {
    throw new Error(`无效端口: ${String(rawPort)}`);
  }

  return { host, port: rawPort };
}

export function readSafeAiEnvFile(filePath?: string): Record<string, string> {
  if (!filePath) return {};
  const resolved = resolve(filePath);
  let stat;
  try {
    stat = lstatSync(resolved);
  } catch {
    return {};
  }
  // Reject symlinks, directories, FIFOs, etc.
  if (!stat.isFile()) {
    return {};
  }

  const entries: Record<string, string> = {};
  for (const rawLine of readFileSync(resolved, 'utf8').split(/\r?\n/)) {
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

export function resolveAiLlmConfig(
  options: { aiEnvPath?: string; dataDir?: string; env?: NodeJS.ProcessEnv } = {},
): AiLlmConfig | undefined {
  const env = options.env ?? process.env;
  const explicitPath = (options.aiEnvPath ?? env.AI_RADAR_AI_ENV ?? '').trim();
  const fallbackDataEnv = options.dataDir ? join(options.dataDir, 'ai.env') : undefined;

  const fileEntries = explicitPath
    ? readSafeAiEnvFile(explicitPath)
    : readSafeAiEnvFile(fallbackDataEnv);

  const apiKey = (
    env.OPTIMAL_LIFE_AI_API_KEY ||
    env.DEEPSEEK_API_KEY ||
    fileEntries.OPTIMAL_LIFE_AI_API_KEY ||
    fileEntries.DEEPSEEK_API_KEY ||
    ''
  ).trim();
  if (!apiKey) return undefined;

  const baseUrl = (
    env.OPTIMAL_LIFE_AI_BASE_URL ||
    env.DEEPSEEK_BASE_URL ||
    fileEntries.OPTIMAL_LIFE_AI_BASE_URL ||
    fileEntries.DEEPSEEK_BASE_URL ||
    DEFAULT_BASE_URL
  ).trim();

  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new Error('外部模型接口 Base URL 格式无效');
  }
  const isLoopback = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  if (parsed.protocol !== 'https:' && !(isLoopback && parsed.protocol === 'http:')) {
    throw new Error('外部模型接口仅允许 HTTPS 或本机回环 HTTP 地址');
  }

  const model = (
    env.OPTIMAL_LIFE_AI_MODEL ||
    env.DEEPSEEK_MODEL ||
    fileEntries.OPTIMAL_LIFE_AI_MODEL ||
    fileEntries.DEEPSEEK_MODEL ||
    DEFAULT_MODEL
  ).trim();
  if (!model) {
    throw new Error('外部模型名称不能为空');
  }

  const effortRaw = (
    env.OPTIMAL_LIFE_AI_EFFORT ||
    fileEntries.OPTIMAL_LIFE_AI_EFFORT ||
    ''
  ).trim();
  if (effortRaw && !EFFORTS.has(effortRaw as ReasoningEffort)) {
    throw new Error('无效推理档位，可选 none | low | medium | high | max');
  }

  const rawTimeout = Number(env.AI_RADAR_LLM_TIMEOUT_MS ?? fileEntries.AI_RADAR_LLM_TIMEOUT_MS ?? 45_000);
  const timeoutMs = Number.isFinite(rawTimeout) && rawTimeout >= 1000 ? Math.min(rawTimeout, 180_000) : 45_000;

  return {
    apiKey,
    baseUrl: baseUrl.replace(/\/+$/, ''),
    model,
    effort: effortRaw ? effortRaw as ReasoningEffort : undefined,
    timeoutMs,
  };
}
