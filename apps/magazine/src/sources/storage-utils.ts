import {
  closeSync,
  fsyncSync,
  openSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';

const STALE_LOCK_MS = 10 * 60 * 1000;

export function atomicWriteFile(dest: string, content: string) {
  const tmp = `${dest}.${process.pid}.${Date.now()}.tmp`;
  const fd = openSync(tmp, 'wx', 0o600);
  try {
    writeFileSync(fd, content, 'utf8');
    fsyncSync(fd);
  } catch (err) {
    closeSync(fd);
    try {
      unlinkSync(tmp);
    } catch {
      /* ignore cleanup error */
    }
    throw err;
  }
  closeSync(fd);
  renameSync(tmp, dest);
}

export function atomicWriteJson(dest: string, data: unknown) {
  atomicWriteFile(dest, JSON.stringify(data, null, 2) + '\n');
}

function isLockStale(lockPath: string): boolean {
  try {
    const stat = statSync(lockPath);
    if (Date.now() - stat.mtimeMs > STALE_LOCK_MS) return true;
    const raw = readFileSync(lockPath, 'utf8');
    const pid = Number.parseInt(raw.split('\n')[0] ?? '', 10);
    if (Number.isSafeInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
        return false;
      } catch (err) {
        return (err as NodeJS.ErrnoException).code === 'ESRCH';
      }
    }
    return false;
  } catch {
    return false;
  }
}

export async function withFileLock<T>(lockPath: string, run: () => Promise<T>): Promise<T> {
  let acquired = false;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(lockPath, 'wx', 0o600);
      try {
        writeFileSync(fd, `${process.pid}\n${Date.now()}\n`, 'utf8');
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
      acquired = true;
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
      if (attempt === 0 && isLockStale(lockPath)) {
        try {
          unlinkSync(lockPath);
        } catch {
          /* lost race removing stale lock */
        }
        continue;
      }
      throw new Error(`另一个采编任务正在运行（锁文件：${lockPath}）`);
    }
  }
  if (!acquired) throw new Error(`无法获取锁文件：${lockPath}`);
  try {
    return await run();
  } finally {
    try {
      unlinkSync(lockPath);
    } catch {
      /* ignore if already removed */
    }
  }
}
