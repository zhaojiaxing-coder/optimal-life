import { expect, test } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openLibrary, openStudy } from '@server/storage/database';
import { importFolder } from '@server/storage/import';
import { buildShared, currentSite } from '@server/shared/build';
import { serve } from '@scripts/static-server';

// docs/system-research D1–D4, synthetic database only.
test('共享需要本人确认，公开站只读取选中版本，撤回立即停止预览', async ({ page, request }) => {
  test.setTimeout(60000);
  const root = mkdtempSync(join(tmpdir(), 'sharing-ui-'));
  const db = openLibrary(root, true);
  openStudy(root, true).close();
  await importFolder(db, root, process.cwd(), true);
  db.close();
  const local = 'http://127.0.0.1:14325',
    shared = 'http://127.0.0.1:14326';
  const path = '/works/tomato-chilling-comparison/';
  const server = spawn(process.execPath, ['apps/magazine/cli/start-private.ts'], {
    env: { ...process.env, OPTIMAL_LIFE_HOME: root, PORT: '14325' },
    stdio: 'inherit',
  });
  const preview = serve(() => currentSite(root), 14326);
  try {
    await expect.poll(async () => (await request.get(local).catch(() => null))?.status()).toBe(200);
    await page.goto(local + path);
    const panel = page.locator('.share-tools');
    await expect(panel).toContainText('仅自己可见');
    await panel.locator('summary').click();
    await panel.getByText('加入共享精选').click();
    await expect(panel).toContainText('待本人确认');
    await panel.getByText('确认共享 v1.0').click();
    await expect(panel.getByRole('status')).toContainText('逐张');
    const boxes = panel.getByRole('checkbox');
    await expect(boxes).toHaveCount(3);
    const popupPromise = page.context().waitForEvent('page');
    await panel.locator('a[href^="/media/"]').first().click();
    const popup = await popupPromise;
    await popup.close();
    await expect(panel).toHaveAttribute('open', '');
    for (const box of await boxes.all()) await box.check();
    await page.screenshot({ path: 'apps/magazine/build/screenshots/11-share-confirm.png' });
    await panel.getByText('确认共享 v1.0').click();
    await expect(panel).toContainText('已确认，待生成');
    await buildShared(root);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(shared);
    await expect(page.locator('article')).toHaveCount(1);
    const search = page.getByRole('searchbox');
    await search.fill('两条都能走回家的路');
    await search.press('Enter');
    await expect(page.getByRole('status')).toContainText('没有匹配');
    await search.fill('基因型');
    await search.press('Enter');
    await expect(page.getByRole('status')).toContainText('找到 1 篇');
    await page.screenshot({ path: 'apps/magazine/build/screenshots/12-shared-search.png' });
    await page.locator('article a').click();
    await expect(page.locator('.prose')).toContainText('基因型');
    await expect(
      page.locator('.masthead-issue-code,.study-tools,.share-tools,.related-item'),
    ).toHaveCount(0);
    await expect(page.locator('img').first()).toHaveJSProperty('complete', true);
    expect(
      await page
        .locator('img')
        .first()
        .evaluate((img) => (img as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
    expect((await request.get(shared + '/study/')).status()).toBe(404);
    expect((await request.get(shared + '/works/morning-route-two-streets/')).status()).toBe(404);
    await page.goto(local + path);
    await expect(panel).toContainText('已生成共享精选');
    await panel.locator('summary').click();
    page.once('dialog', (d) => d.accept());
    await panel.getByText('撤回此版本').click();
    await expect(panel).toContainText('已撤回');
    expect((await request.get(shared + path)).status()).toBe(404);
    expect((await request.get(shared + '/search.json')).status()).toBe(404);
    expect((await request.get(local + path)).status()).toBe(200);
  } finally {
    preview.close();
    if (server.exitCode === null && server.kill()) await once(server, 'exit');
    rmSync(root, { recursive: true, force: true });
  }
});
