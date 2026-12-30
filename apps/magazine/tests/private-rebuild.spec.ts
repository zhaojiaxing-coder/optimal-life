import { expect, test } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { work } from '@server/library/work-queries';
import { createTempLibrary } from './helpers/fixtures';

test('私人站运行中替换构建产物后，首次保存进度仍可加载接口', async ({ request }) => {
  const library = await createTempLibrary({ prefix: 'reader-rebuild-' });
  // Keep node_modules resolution intact without modifying the active site's build.
  const dir = mkdtempSync(join('apps/magazine/build', 'rebuild-'));
  const original = join(dir, 'build/private');
  const launcher = join(dir, 'cli/start-private.ts');
  const origin = 'http://127.0.0.1:14333';
  try {
    mkdirSync(join(dir, 'cli'));
    cpSync('apps/magazine/cli/start-private.ts', launcher);
    cpSync('apps/magazine/build/private', original, { recursive: true });
    const child = spawn(process.execPath, [launcher], {
      env: { ...process.env, PORT: '14333', OPTIMAL_LIFE_HOME: library.root },
      stdio: 'inherit',
    });
    const exited = once(child, 'exit');
    try {
      await expect.poll(async () => (await request.get(origin).catch(() => null))?.status()).toBe(200);
      expect(child.exitCode).toBeNull();
      // A rebuild clears the old hashed chunks before the first POST.
      renameSync(original, join(dir, 'retired'));
      const slug = 'morning-route-two-streets';
      const entry = work(library.db, slug)!;
      const response = await request.post(origin + '/record', {
        headers: { Origin: origin },
        data: { kind: 'progress', slug, version: entry.data.version, anchor: entry.headings[0]!.slug },
      });
      expect(response.status()).toBe(204);
    } finally {
      child.kill();
      await exited;
    }
  } finally {
    library.cleanup();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('私人站启动时回收死进程与超龄旧版运行目录，保留活进程与符号链接目标', async ({ request }) => {
  const library = await createTempLibrary({ prefix: 'reader-cleanup-' });
  const dir = mkdtempSync(join('apps/magazine/build', 'cleanup-'));
  const externalTarget = mkdtempSync(join('apps/magazine/build', 'cleanup-target-'));
  const buildDir = join(dir, 'build');
  const original = join(buildDir, 'private');
  const launcher = join(dir, 'cli/start-private.ts');
  const origin = 'http://127.0.0.1:14334';
  try {
    mkdirSync(join(dir, 'cli'));
    mkdirSync(buildDir, { recursive: true });
    cpSync('apps/magazine/cli/start-private.ts', launcher);
    cpSync('apps/magazine/build/private', original, { recursive: true });

    // Obtain a guaranteed-dead PID by spawning and awaiting a short-lived process.
    const shortLived = spawn(process.execPath, ['-e', 'process.exit(0)']);
    await once(shortLived, 'exit');
    const deadPid = shortLived.pid!;

    const deadDir = join(buildDir, `private-run-${deadPid}-dead`);
    const aliveDir = join(buildDir, `private-run-${process.pid}-alive`);
    const oldLegacyDir = join(buildDir, 'private-run-oldleg');
    const freshLegacyDir = join(buildDir, 'private-run-newleg');
    const symlinkEntry = join(buildDir, `private-run-${deadPid}-sym`);
    const sentinel = join(externalTarget, 'keep.txt');

    for (const d of [deadDir, aliveDir, oldLegacyDir, freshLegacyDir]) {
      mkdirSync(d, { recursive: true });
    }
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    utimesSync(oldLegacyDir, fifteenMinutesAgo, fifteenMinutesAgo);
    writeFileSync(sentinel, 'preserve');
    symlinkSync(externalTarget, symlinkEntry);

    const child = spawn(process.execPath, [launcher], {
      env: { ...process.env, PORT: '14334', OPTIMAL_LIFE_HOME: library.root },
      stdio: 'inherit',
    });
    const exited = once(child, 'exit');
    try {
      await expect.poll(async () => (await request.get(origin).catch(() => null))?.status()).toBe(200);
      expect(existsSync(deadDir)).toBe(false);
      expect(existsSync(oldLegacyDir)).toBe(false);
      expect(existsSync(aliveDir)).toBe(true);
      expect(existsSync(freshLegacyDir)).toBe(true);
      expect(existsSync(sentinel)).toBe(true);
      const activeRuntimeDirs = readdirSync(buildDir).filter((name) =>
        name.startsWith(`private-run-${child.pid}-`),
      );
      expect(activeRuntimeDirs.length).toBe(1);
    } finally {
      child.kill();
      await exited;
    }
    const leftoverOwnDirs = readdirSync(buildDir).filter((name) =>
      name.startsWith(`private-run-${child.pid}-`),
    );
    expect(leftoverOwnDirs.length).toBe(0);
  } finally {
    library.cleanup();
    rmSync(dir, { recursive: true, force: true });
    rmSync(externalTarget, { recursive: true, force: true });
  }
});
