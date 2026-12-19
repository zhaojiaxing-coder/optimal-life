import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { ZodType } from 'zod';

const fileLocks = new Map<string, Promise<unknown>>();

export function withFileMutex<T>(filePath: string, task: () => Promise<T> | T): Promise<T> {
  const key = resolve(filePath);
  const previous = fileLocks.get(key) ?? Promise.resolve();
  const next = previous.then(
    () => task(),
    () => task(),
  );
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

export function writeJsonAtomicSync(filePath: string, value: unknown): void {
  const target = resolve(filePath);
  const dir = dirname(target);
  mkdirSync(dir, { recursive: true });
  const tmpPath = `${target}.tmp.${process.pid}.${randomUUID()}`;
  const serialized = `${JSON.stringify(value, null, 2)}\n`;
  try {
    writeFileSync(tmpPath, serialized, { encoding: 'utf8', mode: 0o600 });
    renameSync(tmpPath, target);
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
  const parsed: unknown = JSON.parse(rawText);
  return schema.parse(parsed);
}
