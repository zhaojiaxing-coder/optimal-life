import { cpSync, lstatSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RUNTIME_PREFIX = 'private-run-';
const PID_DIR_RE = /^private-run-([1-9]\d*)-/;
const LEGACY_GRACE_MS = 10 * 60 * 1000;

function isPidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== 'ESRCH';
  }
}

// Reclaim sibling runtime copies left behind by killed or crashed processes without following symlinks.
function cleanupStaleRuntimeDirs(buildDir: string): void {
  let entries: string[];
  try {
    entries = readdirSync(buildDir);
  } catch {
    return;
  }
  const now = Date.now();
  for (const name of entries) {
    if (!name.startsWith(RUNTIME_PREFIX)) continue;
    const target = join(buildDir, name);
    let stat;
    try {
      stat = lstatSync(target);
    } catch {
      continue;
    }
    if (!stat.isDirectory()) continue;

    const match = PID_DIR_RE.exec(name);
    if (match) {
      const pid = Number(match[1]);
      if (!Number.isSafeInteger(pid) || pid === process.pid || isPidAlive(pid)) continue;
    } else if (now - stat.mtimeMs < LEGACY_GRACE_MS) {
      continue;
    }

    try {
      rmSync(target, { recursive: true, force: true });
    } catch {
      // Best-effort cleanup; ignore races with sibling processes.
    }
  }
}

// The private reader is only for this computer, regardless of shell HOST settings.
process.env.HOST = '127.0.0.1';
process.env.PORT = process.env.PORT || '4323';

// Astro imports route chunks on demand. A later build replaces their hashed filenames.
// Keep the server and its matching client assets together for this process's lifetime.
const build = join(import.meta.dirname, '../build');
cleanupStaleRuntimeDirs(build);
const runtime = mkdtempSync(join(build, `${RUNTIME_PREFIX}${process.pid}-`));
process.once('exit', () => rmSync(runtime, { recursive: true, force: true }));
process.once('SIGINT', () => process.exit(130));
process.once('SIGTERM', () => process.exit(143));
cpSync(join(build, 'private'), runtime, { recursive: true });
await import(pathToFileURL(join(runtime, 'server/entry.mjs')).href);
