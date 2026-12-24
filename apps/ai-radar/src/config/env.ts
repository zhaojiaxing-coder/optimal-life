import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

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
const LOOPBACK_URL_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
const EFFORTS = new Set<ReasoningEffort>(['none', 'low', 'medium', 'high', 'max']);
const MAX_AI_ENV_BYTES = 64 * 1024;

export const DEFAULT_PORT = 4325;
export const DEFAULT_HOST = '127.0.0.1';
export const DEFAULT_BASE_URL = 'https://api.deepseek.com/v1';
export const DEFAULT_MODEL = 'deepseek-flash';

// src/config 与 dist/config 都以应用目录为基准，避免从不同工作目录启动时改变边界。
const appRoot = resolve(import.meta.dirname, '../..');
const repositoryRoot = basename(dirname(appRoot)) === 'apps' ? resolve(appRoot, '../..') : appRoot;

function actualPath(input: string): string {
  const target = resolve(input);
  let parent = target;
  for (;;) {
    try {
      return resolve(realpathSync(parent), relative(parent, target));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT' || parent === dirname(parent)) throw error;
      parent = dirname(parent);
    }
  }
}

function containsPath(root: string, target: string): boolean {
  const rel = relative(root, target);
  return !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep);
}

export function resolveDataDir(override?: string, env: NodeJS.ProcessEnv = process.env): string {
  const home = homedir();
  const mac = process.platform === 'darwin';
  const defaultBase = join(home, mac ? 'Library/Application Support' : '.local/share');
  const defaultDir = mac
    ? join(defaultBase, 'Optimal Life AI Radar')
    : join(env.XDG_DATA_HOME?.trim() || defaultBase, 'optimal-life-ai-radar');
  const target = actualPath((override ?? env.AI_RADAR_DATA_DIR)?.trim() || defaultDir);
  if (containsPath(repositoryRoot, target)) throw new Error('日报数据必须存放在代码仓库以外');
  const magazine = actualPath(env.OPTIMAL_LIFE_HOME || join(defaultBase, 'Optimal Life'));
  if (containsPath(magazine, target) || containsPath(target, magazine)) {
    throw new Error('日报数据目录与杂志数据目录不能重叠');
  }
  return target;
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
  if (stat.size > MAX_AI_ENV_BYTES) {
    throw new Error(`ai.env 文件超过 64 KB 上限，已拒绝读取：${resolved}`);
  }
  if (process.platform !== 'win32' && (stat.mode & 0o077) !== 0) {
    const modeOctal = (stat.mode & 0o777).toString(8);
    throw new Error(`ai.env 权限过宽（当前 ${modeOctal}），请先执行 chmod 600 "${resolved}" 后重试`);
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

  const normalizedBaseUrl = validateAiBaseUrl(baseUrl);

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
    baseUrl: normalizedBaseUrl,
    model,
    effort: effortRaw ? effortRaw as ReasoningEffort : undefined,
    timeoutMs,
  };
}

export function validateAiBaseUrl(baseUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(baseUrl.trim());
  } catch {
    throw new Error('外部模型接口 Base URL 格式无效');
  }
  if (parsed.username || parsed.password) {
    throw new Error('外部模型接口 Base URL 不允许包含内嵌凭据');
  }
  const isLoopback = LOOPBACK_URL_HOSTNAMES.has(parsed.hostname.toLowerCase());
  if (parsed.protocol !== 'https:' && !(isLoopback && parsed.protocol === 'http:')) {
    throw new Error('外部模型接口仅允许 HTTPS 或本机回环 HTTP 地址');
  }
  return baseUrl.trim().replace(/\/+$/, '');
}
