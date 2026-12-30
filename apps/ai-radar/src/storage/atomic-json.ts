import { randomUUID } from 'node:crypto';
import {
  closeSync,
  fstatSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import type { ZodType } from 'zod';

const fileLocks = new Map<string, Promise<unknown>>();
const MAX_JSON_READ_CACHE_ENTRIES = 128;
const jsonReadCache = new Map<string, {
  schema: ZodType<unknown>;
  mtimeMs: number;
  size: number;
  ino: number;
  value: unknown;
}>();
const STALE_LOCK_MS = 30_000;
const LOCK_TIMEOUT_MS = 15_000;
const CORRUPT_LOCK_GRACE_MS = 5_000;

interface LockPayload {
  pid: number;
  token: string;
  createdAt: number;
}

function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

function readLockPayload(lockPath: string): LockPayload | undefined {
  try {
    const raw = readFileSync(lockPath, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'pid' in parsed &&
      'token' in parsed &&
      'createdAt' in parsed &&
      typeof parsed.pid === 'number' &&
      typeof parsed.token === 'string' &&
      typeof parsed.createdAt === 'number'
    ) {
      return { pid: parsed.pid, token: parsed.token, createdAt: parsed.createdAt };
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function tryBreakStaleLock(lockPath: string): boolean {
  let stat;
  try {
    stat = lstatSync(lockPath);
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT';
  }
  const ageMs = Date.now() - stat.mtimeMs;
  if (!stat.isFile()) {
    try {
      unlinkSync(lockPath);
      return true;
    } catch (error) {
      return (error as NodeJS.ErrnoException).code === 'ENOENT';
    }
  }
  const payload = readLockPayload(lockPath);
  const expired = payload
    ? Date.now() - payload.createdAt > STALE_LOCK_MS || !isProcessAlive(payload.pid)
    : ageMs > CORRUPT_LOCK_GRACE_MS;
  if (!expired) return false;
  try {
    unlinkSync(lockPath);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT';
  }
}

async function acquireProcessFileLock(filePath: string): Promise<() => void> {
  const lockPath = `${filePath}.lock`;
  mkdirSync(dirname(lockPath), { recursive: true });
  const token = randomUUID();
  const deadline = Date.now() + LOCK_TIMEOUT_MS;
  let delayMs = 10;

  for (;;) {
    try {
      const fd = openSync(lockPath, 'wx', 0o600);
      try {
        const payload: LockPayload = { pid: process.pid, token, createdAt: Date.now() };
        writeFileSync(fd, JSON.stringify(payload), 'utf8');
      } finally {
        closeSync(fd);
      }
      return () => {
        const current = readLockPayload(lockPath);
        if (current && current.token !== token) return;
        try {
          unlinkSync(lockPath);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
            console.error('[ai-radar] 释放文件锁失败:', lockPath, error instanceof Error ? error.message : String(error));
          }
        }
      };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'EEXIST') throw error;
      if (tryBreakStaleLock(lockPath)) continue;
      if (Date.now() >= deadline) {
        throw new Error(`等待文件锁超时：${lockPath}`);
      }
      await delay(delayMs + Math.floor(Math.random() * 10));
      delayMs = Math.min(delayMs * 2, 100);
    }
  }
}

export function withFileMutex<T>(filePath: string, task: () => Promise<T> | T): Promise<T> {
  const key = resolve(filePath);
  const previous = fileLocks.get(key) ?? Promise.resolve();
  const runWithCrossProcessLock = async (): Promise<T> => {
    const release = await acquireProcessFileLock(key);
    try {
      return await task();
    } finally {
      release();
    }
  };
  const next = previous.then(runWithCrossProcessLock, runWithCrossProcessLock);
  const sentinel = next.then(
    () => undefined,
    () => undefined,
  );
  fileLocks.set(key, sentinel);
  sentinel.finally(() => {
    if (fileLocks.get(key) === sentinel) {
      fileLocks.delete(key);
    }
  });
  return next;
}

function invalidateJsonReadCache(target: string): void {
  jsonReadCache.delete(target);
}

function setJsonReadCache(
  target: string,
  entry: {
    schema: ZodType<unknown>;
    mtimeMs: number;
    size: number;
    ino: number;
    value: unknown;
  },
): void {
  jsonReadCache.delete(target);
  jsonReadCache.set(target, entry);
  while (jsonReadCache.size > MAX_JSON_READ_CACHE_ENTRIES) {
    const oldest = jsonReadCache.keys().next().value;
    if (oldest === undefined) break;
    jsonReadCache.delete(oldest);
  }
}

function parseJsonValidated<T>(target: string, rawText: string, schema: ZodType<T>): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (error) {
    throw new Error(`数据文件 JSON 损坏（${target}）：${error instanceof Error ? error.message : String(error)}`);
  }
  const validated = schema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(`数据文件结构校验失败（${target}）：${validated.error.issues[0]?.message ?? '格式不合法'}`);
  }
  return validated.data;
}

export function writeJsonAtomicSync(filePath: string, value: unknown): void {
  const target = resolve(filePath);
  const dir = dirname(target);
  mkdirSync(dir, { recursive: true });
  const tmpPath = `${target}.tmp.${process.pid}.${randomUUID()}`;
  const serialized = `${JSON.stringify(value, null, 2)}\n`;
  try {
    const fd = openSync(tmpPath, 'w', 0o600);
    try {
      writeFileSync(fd, serialized, 'utf8');
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(tmpPath, target);
    // Invalidate immediately so same-tick read-after-write never serves a stale cached value.
    invalidateJsonReadCache(target);
    let dirFd: number | undefined;
    try {
      dirFd = openSync(dir, 'r');
      fsyncSync(dirFd);
    } catch {
      // Directory fsync is not supported on all filesystems.
    } finally {
      if (dirFd !== undefined) closeSync(dirFd);
    }
  } catch (error) {
    try {
      rmSync(tmpPath, { force: true });
    } catch {
      // ignore cleanup errors
    }
    throw error;
  }
}

export function readJsonValidatedSync<T>(
  filePath: string,
  schema: ZodType<T>,
  fallback: () => T,
): T {
  const target = resolve(filePath);
  let rawText: string;
  try {
    rawText = readFileSync(target, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return fallback();
    }
    throw error;
  }
  return parseJsonValidated(target, rawText, schema);
}

// Writes use POSIX atomic rename, so pure readers skip lock files and validate cache by stat fingerprint.
export function readJsonValidatedCachedSync<T>(
  filePath: string,
  schema: ZodType<T>,
  fallback: () => T,
): T {
  const target = resolve(filePath);
  let stat;
  try {
    stat = statSync(target);
  } catch (error) {
    invalidateJsonReadCache(target);
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return fallback();
    }
    throw error;
  }

  const cached = jsonReadCache.get(target);
  if (
    cached &&
    cached.schema === schema &&
    cached.mtimeMs === stat.mtimeMs &&
    cached.size === stat.size &&
    cached.ino === stat.ino
  ) {
    setJsonReadCache(target, cached);
    return structuredClone(cached.value) as T;
  }

  // Open once and fstat the fd so the cached fingerprint matches the exact bytes parsed.
  let fd: number;
  let readStat;
  let rawText: string;
  try {
    fd = openSync(target, 'r');
  } catch (error) {
    invalidateJsonReadCache(target);
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return fallback();
    }
    throw error;
  }
  try {
    readStat = fstatSync(fd);
    rawText = readFileSync(fd, 'utf8');
  } catch (error) {
    invalidateJsonReadCache(target);
    throw error;
  } finally {
    closeSync(fd);
  }

  let validated: T;
  try {
    validated = parseJsonValidated(target, rawText, schema);
  } catch (error) {
    invalidateJsonReadCache(target);
    throw error;
  }

  setJsonReadCache(target, {
    schema,
    mtimeMs: readStat.mtimeMs,
    size: readStat.size,
    ino: readStat.ino,
    value: validated,
  });
  return structuredClone(validated);
}

export function withValidatedJson<T, R>(
  filePath: string,
  schema: ZodType<T>,
  fallback: () => T,
  task: (current: T) => R | Promise<R>,
): Promise<R> {
  return withFileMutex(filePath, () => task(readJsonValidatedSync(filePath, schema, fallback)));
}
