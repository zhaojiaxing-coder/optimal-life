import { expect, test } from '@playwright/test';
import { join } from 'node:path';
import { importFolder } from '@server/storage/import';
import { work } from '@server/library/work-queries';
import { buildWorkMarkdown } from './helpers/fixtures';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { localDay } from '@server/library/work-queries';
import { openLibrary } from '@server/storage/database';
import { assertNoAxeViolations, createPrivateEnv } from './helpers/private-env';
import { seedLibrarySourcesFixture, seedLibraryWorksFixture } from './helpers/private-fixtures';

const port = '14332';
const baseURL = 'http://127.0.0.1:' + port;
test.use({ baseURL });

test('私人站 /library/ 文章库：成稿全量排序与筛选、专题原文折叠检索、缺源降级、版本与未来稿隔离、双主题与响应式无障碍', async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(90000);
  const { temp, root, db, start, stop, cleanup } = await createPrivateEnv({
    prefix: 'optimal-library-',
    port,
    request,
  });

  const today = localDay();
  const { expectedWorkCount } = await seedLibraryWorksFixture(temp, root, db, today);
  const { indexFile, fundDigest, writeValidIndex } = seedLibrarySourcesFixture(root);
  writeValidIndex();

  // Snapshot DB tables to verify zero DB writes
  const beforeCurrent = db.prepare('SELECT slug, id FROM current ORDER BY slug').all();
  const beforeVersions = db.prepare('SELECT id, slug, version FROM versions ORDER BY id').all();
  db.close();

  await start();
  try {
    // 1. Homepage PersonalTopBar & issue overview direct entry to /library/
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const nav = page.locator('.pa-nav');
    for (const label of ['今日', '文章库', '往期', '检索', '书房', '选题书架']) {
      await expect(nav.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    const homeLibraryLink = page.locator('.pa-issue-meta-links a[href="/library/"]');
    await expect(homeLibraryLink).toBeVisible();
    await homeLibraryLink.click();
    await expect(page).toHaveURL('/library/');
    await expect(page.locator('.pa-nav a[aria-current="page"]')).toHaveText('文章库');
    await expect(page.locator('[data-work-card]')).toHaveCount(4);
    await expect(page.locator('[data-work-topic="纪实摄影"]')).toHaveCount(0);
    expect((await request.get('/issues/1/')).status()).toBe(200);
    expect((await request.get('/works/paris-chairs-in-four-seasons/?issue=1')).status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('data-surface', 'personal-article');

    // 2. Ready works list: ordering, fields, isolation, direct click to /works/slug/, and topic filter
    const workCards = page.locator('[data-work-card]');
    const visibleTitles = await workCards.locator('.lib-work-title a').allInnerTexts();
    expect(visibleTitles.indexOf('未入刊成稿丙：同日最新入库')).toBeLessThan(
      visibleTitles.indexOf('未入刊成稿乙：同日较早入库'),
    );
    expect(visibleTitles.indexOf('未入刊成稿乙：同日较早入库')).toBeLessThan(
      visibleTitles.indexOf('修订新版唯一成稿'),
    );
    expect(visibleTitles.indexOf('修订新版唯一成稿')).toBeLessThan(
      visibleTitles.indexOf('未入刊成稿甲：旧日记录'),
    );

    const pageBodyText = await page.locator('body').innerText();
    expect(pageBodyText).not.toContain('历史初版旧题不应出现');
    expect(pageBodyText).not.toContain('未来日期预排稿件不可见');
    expect(pageBodyText).not.toContain('非就绪草稿不可见');
    expect(pageBodyText).not.toContain('这条失效导读不应显示在文章库');
    expect(pageBodyText).not.toContain('重复摘要导读不应显示');
    expect(pageBodyText).not.toContain('重复链接导读不应显示');
    expect(pageBodyText).not.toContain('无效摘要格式导读不应显示');
    expect(pageBodyText).not.toContain('危险协议链接导读不应显示');
    expect(pageBodyText).not.toContain('UNEXPECTED_RAW_BODY_MUST_NOT_APPEAR');

    // 列表先于所有筛选项。选中主题后折回，保留筛选结果和键盘焦点。
    const filter = page.locator('.lib-filter');
    await expect(filter).not.toHaveAttribute('open', '');
    await expect(workCards.first()).toBeInViewport();
    await filter.locator('summary').click();
    await page.locator('[data-work-topic="家居观察"]').click();
    await expect(page.locator('[data-work-card]:visible')).toHaveCount(2);
    await expect(page.locator('[data-works-count]')).toContainText('已筛选「家居观察」');
    await expect(filter).not.toHaveAttribute('open', '');
    await expect(filter.locator('summary')).toBeFocused();
    await expect(filter.locator('summary')).toContainText('家居观察');
    await filter.locator('summary').click();
    await page.locator('[data-work-topic=""]').click();
    await expect(page.locator('[data-works-count]')).toContainText('共 ' + expectedWorkCount + ' 篇');

    // Direct navigation to reserve work /works/reserve-gamma/
    const cspViolations: string[] = [];
    await page.addInitScript(() => {
      const store = window as unknown as { __csp: string[] };
      store.__csp = [];
      document.addEventListener('securitypolicyviolation', (ev) => {
        store.__csp.push(ev.violatedDirective + ':' + ev.blockedURI);
      });
    });
    await page.locator('.lib-work-title a[href="/works/reserve-gamma/"]').click();
    await expect(page).toHaveURL('/works/reserve-gamma/');
    // Desktop reader must not load the player before an explicit request.
    await expect(page.locator('.pa-inline-video')).toHaveCount(0);
    await page.route('https://www.youtube-nocookie.com/**', route => route.abort());
    await page.locator('.pa-play-video').click();
    await expect(page.locator('.pa-inline-video')).toHaveAttribute(
      'src', 'https://www.youtube-nocookie.com/embed/SNJduzbAzdY',
    );
    await expect(page.locator('a.editorial-video')).toBeVisible();
    const violations = await page.evaluate(
      () => (window as unknown as { __csp: string[] }).__csp,
    );
    cspViolations.push(...violations);
    expect(cspViolations).toEqual([]);
    const pageRes = await request.get('/');
    expect(pageRes.headers()['content-security-policy']).toContain(
      'frame-src https://www.youtube-nocookie.com',
    );
    expect((await request.put('/record', { data: { kind: 'favorite', slug: 'x', version: '1.0', saved: true } })).status()).toBe(403);
    expect((await request.patch('/share', { data: {} })).status()).toBe(403);
    expect((await request.delete('/shelf', { data: {} })).status()).toBe(403);
    expect(
      (
        await request.post('/record', {
          headers: { origin: baseURL, 'content-type': 'application/json' },
          data: JSON.stringify({ pad: 'x'.repeat(70 * 1024) }),
        })
      ).status(),
    ).toBe(413);
    await expect(page.locator('.pa-title')).toHaveText('未入刊成稿丙：同日最新入库');
    await page.locator('.pa-crumb-issue').click();
    await expect(page).toHaveURL('/library/');

    // 3. Editorial sources section: collapsed initially (>3 groups), quick jump & filter for 基金/股票/AI, link to /shelf#a<digest>
    const fundGroup = page.locator('details[data-topic="基金"]');
    await expect(fundGroup).not.toHaveAttribute('open', '');
    await page.locator('.lib-source-pills a[data-source-jump="基金"]').click();
    await expect(fundGroup).toHaveAttribute('open', '');
    const fundGuideLink = fundGroup.locator(`a[href="/shelf#a${fundDigest}"]`);
    await expect(fundGuideLink).toBeVisible();
    await expect(fundGuideLink).toContainText('从共同基金的持有结构、费用和收益计算入门');
    await expect(fundGroup).toContainText('Saylor Academy · personal-finance');
    await expect(fundGroup).toContainText('可离线');

    // Live filter input for AI
    const searchInput = page.locator('[data-source-input]');
    await searchInput.fill('Agent');
    await expect(page.locator('details[data-topic="AI"]')).toHaveAttribute('open', '');
    await expect(page.locator('details[data-topic="AI"]')).toContainText('原站阅读');
    await expect(fundGroup).toBeHidden();
    await page.locator('[data-source-clear]').click();
    await expect(fundGroup).toBeVisible();

    // Expand all / collapse all
    const toggleAllBtn = page.locator('[data-source-toggle-all]');
    await expect(toggleAllBtn).toBeVisible();
    await toggleAllBtn.click();
    await expect(page.locator('details[data-topic="股票"]')).toHaveAttribute('open', '');
    await expect(toggleAllBtn).toHaveText('收起全部方向');
    await toggleAllBtn.click();
    await expect(page.locator('details[data-topic="股票"]')).not.toHaveAttribute('open', '');

    // Clicking /shelf#a<digest> reaches shelf anchor
    await page.locator('.lib-source-pills a[data-source-jump="基金"]').click();
    await fundGuideLink.click();
    await expect(page).toHaveURL(`/shelf#a${fundDigest}`);
    await expect(page.locator(`#a${fundDigest}`)).toBeVisible();

    // 4. Light & Dark theme + Axe checks + Responsive viewports with zero horizontal overflow
    await page.goto('/library/');
    await assertNoAxeViolations(page, 'library light');

    await page.locator('details.pa-prefs > summary').click();
    await page.locator('details.pa-prefs [data-pref-key="theme"][data-pref-value="dark"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
    ).toBe('rgb(16, 23, 34)');
    await assertNoAxeViolations(page, 'library dark');

    // Switch back to light for responsive checks
    await page.locator('details.pa-prefs [data-pref-key="theme"][data-pref-value="light"]').click();
    await page.keyboard.press('Escape');

    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 320, height: 720 },
    ]) {
      await page.setViewportSize(vp);
      const metrics = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      }));
      expect(metrics.sw, `horizontal overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(
        metrics.iw + 1,
      );
    }

    await assertNoAxeViolations(page, 'library narrow');

    // 5. No-JS SSR filtering & native <details> expand
    const noJsCtx = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 1440, height: 900 },
    });
    const noJsPage = await noJsCtx.newPage();
    await noJsPage.goto('/library/?topic=' + encodeURIComponent('理财基础'));
    await expect(noJsPage.locator('[data-work-card]:visible')).toHaveCount(1);
    await expect(noJsPage.locator('[data-work-card]:visible')).toContainText('未入刊成稿乙');
    await noJsPage.locator('details[data-topic="AI"] > summary').click();
    await expect(noJsPage.locator('details[data-topic="AI"]')).toHaveAttribute('open', '');
    await noJsCtx.close();

    // 6. Missing/corrupt sources/index.json does NOT affect ready works
    rmSync(indexFile, { force: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/library/');
    await expect(page.locator('[data-work-card]')).toHaveCount(expectedWorkCount);
    await expect(page.locator('#sources-directory')).toContainText('专题原文目录暂不可用');
    await assertNoAxeViolations(page, 'library missing sources');
  } finally {
    await stop();
    const dbCheck = openLibrary(root, false, true);
    try {
      expect(dbCheck.prepare('SELECT slug, id FROM current ORDER BY slug').all()).toEqual(
        beforeCurrent,
      );
      expect(dbCheck.prepare('SELECT id, slug, version FROM versions ORDER BY id').all()).toEqual(
        beforeVersions,
      );
    } finally {
      dbCheck.close();
    }
    await cleanup();
  }
});

test.describe('独立作品', () => {
  const port = '14342';
  const origin = 'http://127.0.0.1:' + port;
  test.use({ baseURL: origin });

  test('首期前可收藏、续读和检索，到期前保留旧版', async ({ page, request }) => {
    const env = await createPrivateEnv({ prefix: 'standalone-', port, request, seed: false });
    const slug = 'white-egret';
    const publish = async (version: string, title: string, publishedAt: string) => {
      const folder = join(env.temp, version);
      mkdirSync(join(folder, 'works'), { recursive: true });
      writeFileSync(join(folder, 'works', 'bird.md'), buildWorkMarkdown({
        slug, title, version, publishedAt, topic: '自然', deck: '观察归鸟', readingMinutes: 7,
        body: '## 暮色\n\n湖边的鸟。',
      }));
      await importFolder(env.db, env.root, folder);
    };
    try {
      await publish('1.0', '白鹭观察', localDay());
      await env.start();
      await page.goto('/works/white-egret/');
      await page.getByRole('button', { name: '收藏到书房' }).first().click();
      await expect(page.getByRole('button', { name: '已收藏，取消收藏' }).first()).toBeVisible();
      const anchor = work(env.db, slug)!.headings[0]!.slug;
      expect((await request.post('/record', {
        headers: { origin }, data: { kind: 'progress', slug, version: '1.0', anchor },
      })).status()).toBe(204);
      await page.goto('/study/');
      await expect(page.getByRole('heading', { name: '书房' })).toBeVisible();
      await publish('2.0', '候鸟新修订', '2099-01-01');
      await page.goto('/study/');
      await expect(page.locator('article a', { hasText: '白鹭观察' })).toHaveCount(2);
      await page.goto('/');
      await expect(page.locator('a[href*="?v=1.0#"]')).toHaveAttribute('href', '/works/white-egret/?v=1.0#' + anchor);
      for (const url of ['/library/', '/search/?q=白鹭', '/works/white-egret/']) {
        await page.goto(url);
        await expect(page.locator('body')).toContainText('白鹭观察');
        await expect(page.locator('body')).not.toContainText('候鸟新修订');
      }
      await page.goto('/search/?q=候鸟');
      await expect(page.locator('body')).toContainText('没有匹配内容');
      expect((await request.get('/works/white-egret/?v=2.0')).status()).toBe(404);
    } finally {
      await env.cleanup();
    }
  });
});
