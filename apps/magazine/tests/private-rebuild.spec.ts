import { expect, test } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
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
