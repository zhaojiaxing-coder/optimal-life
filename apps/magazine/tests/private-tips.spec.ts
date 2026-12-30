import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assertNoAxeViolations, createPrivateEnv } from './helpers/private-env';

test.describe('私人站 /tips/ 生活手册', () => {
  const port = '14355';
  const baseURL = 'http://127.0.0.1:' + port;
  test.use({ baseURL });

  test('导航入口、筛选同步（href/hidden/URL/hash）、空结果与无障碍校验', async ({
    page,
    request,
  }) => {
    test.setTimeout(90000);
    const { root, db, start, cleanup } = await createPrivateEnv({
      prefix: 'optimal-tips-',
      port,
      request,
    });

    const tipsDir = join(root, 'editorial', 'tips');
    mkdirSync(tipsDir, { recursive: true });
    writeFileSync(
      join(tipsDir, '01-skincare.json'),
      JSON.stringify({
        slug: 'skincare',
        category: '护肤与形象',
        order: 1,
        description: '日常清洁与防护',
        tips: [
          {
            id: 'daily-sunscreen',
            title: '每天防晒',
            level: 'consensus',
            action: '户外活动涂抹 SPF30+ 广谱防晒并每两小时补涂。',
            avoid: '阴天不要完全跳过防晒。',
            why: '减少光老化与皮肤癌风险。',
            scope: '一般成年人',
            tags: ['防晒', 'UVA'],
            sources: [
              {
                region: 'intl',
                authority: 'AAD',
                title: 'Sunscreen FAQs',
                url: 'https://www.aad.org/media/stats-sunscreen',
                verifiedAt: '2026-12-24',
              },
            ],
          },
          {
            id: 'avoid-mixing-acids',
            title: '避免盲目叠加高浓度酸',
            level: 'red_line',
            action: '一次只引入一种活性成分并观察耐受。',
            avoid: '不要在同一晚叠加多种高浓度剥脱酸。',
            why: '降低皮肤屏障受损和灼伤风险。',
            scope: '敏感肌尤甚',
            tags: ['屏障', '刷酸'],
            sources: [
              {
                region: 'cn',
                authority: 'NMPA',
                title: '化妆品安全提示',
                url: 'https://www.nmpa.gov.cn/',
                verifiedAt: '2026-12-22',
              },
            ],
          },
        ],
      }),
    );
    writeFileSync(
      join(tipsDir, '02-diet.json'),
      JSON.stringify({
        slug: 'diet',
        category: '饮食与精力',
        order: 2,
        description: '日常高回报饮食原则',
        tips: [
          {
            id: 'oil-rotation',
            title: '食用油轮换',
            level: 'consensus',
            action: '烹调油每日控制在 25-30g，并交替使用不同油种。',
            why: '不同油脂脂肪酸比例互补。',
            scope: '健康成年人',
            tags: ['食用油', '脂肪酸'],
            sources: [
              {
                region: 'cn',
                authority: '中国营养学会',
                title: '膳食指南 2022',
                url: 'http://dg.cnsoc.org/article/04/ApX3_ozGTmSoqQaFFh5z_Q.html',
                verifiedAt: '2026-12-20',
              },
            ],
          },
        ],
      }),
    );

    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      // The private reader intentionally ships no favicon.ico asset.
      if (msg.location().url === `${baseURL}/favicon.ico`) return;
      consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });

    db.close();
    await start();
    try {
      // 1. Homepage PersonalTopBar link and navigation without overflow.
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/');
      const tipsNavLink = page.locator('.pa-nav').getByRole('link', { name: '生活手册', exact: true });
      await expect(tipsNavLink).toBeVisible();
      await expect(tipsNavLink).toHaveAttribute('href', '/tips/');
      const homeOverflow = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      }));
      expect(homeOverflow.sw).toBeLessThanOrEqual(homeOverflow.iw + 1);

      await tipsNavLink.click();
      await expect(page).toHaveURL('/tips/');
      await expect(page.locator('.pa-nav a[aria-current="page"]')).toHaveText('生活手册');
      await expect(page.locator('[data-tip-card]:visible')).toHaveCount(3);
      await expect(page.locator('#tips-summary')).toContainText('共 3 条 · 2 类 · 最近核实 2026-12-24');

      // 2. Category chip syncs URL, chip hrefs, hidden inputs, and group counts.
      await page.locator('[data-tip-cat-chip="diet"]').click();
      await expect(page).toHaveURL('/tips/?cat=diet');
      await expect(page.locator('[data-tip-card]:visible')).toHaveCount(1);
      await expect(page.locator('[data-tip-group="skincare"]')).toBeHidden();
      await expect(page.locator('[data-tip-group="diet"] [data-group-count]')).toHaveText('1 条');
      await expect(page.locator('#tips-search-form input[type="hidden"][name="cat"]')).toHaveValue('diet');
      await expect(page.locator('[data-tip-level-chip="consensus"]')).toHaveAttribute(
        'href',
        '/tips/?cat=diet&level=consensus',
      );

      // 3. Level chip + keyword search syncs URL, hrefs, hidden inputs, and empty-filter state.
      await page.locator('[data-tip-level-chip="red_line"]').click();
      await expect(page).toHaveURL('/tips/?cat=diet&level=red_line');
      await expect(page.locator('#tips-search-form input[type="hidden"][name="level"]')).toHaveValue('red_line');
      await expect(page.locator('[data-tip-card]:visible')).toHaveCount(0);
      await expect(page.locator('#tips-empty-filter')).toBeVisible();
      await expect(page.locator('[data-tip-cat-chip="skincare"]')).toHaveAttribute(
        'href',
        '/tips/?cat=skincare&level=red_line',
      );

      // 4. Switching category clears hash when the targeted #tip-... card becomes hidden.
      await page.goto('/tips/#tip-daily-sunscreen');
      await expect(page).toHaveURL(/#tip-daily-sunscreen$/);
      await page.locator('[data-tip-cat-chip="diet"]').click();
      await expect(page).toHaveURL('/tips/?cat=diet');
      expect(await page.evaluate(() => window.location.hash)).toBe('');

      // 5. Keyword search + reset button restores full list and clears hash/hidden inputs.
      await page.goto('/tips/#tip-oil-rotation');
      await page.locator('#tips-search-input').fill('防晒');
      await expect(page).toHaveURL(/\/tips\/\?q=%E9%98%B2%E6%99%92$/);
      await expect(page.locator('[data-tip-card]:visible')).toHaveCount(1);
      await expect(page.locator('[data-tip-cat-chip="skincare"]')).toHaveAttribute(
        'href',
        '/tips/?cat=skincare&q=%E9%98%B2%E6%99%92',
      );
      await page.locator('#tips-clear-btn').click();
      await expect(page).toHaveURL('/tips/');
      await expect(page.locator('#tips-search-form input[type="hidden"]')).toHaveCount(0);
      await expect(page.locator('[data-tip-card]:visible')).toHaveCount(3);
      await expect(page.locator('#tips-empty-filter')).toBeHidden();

      // 6. Responsive overflow + Axe accessibility checks.
      await assertNoAxeViolations(page, 'tips light');
      for (const vp of [
        { width: 1440, height: 900 },
        { width: 768, height: 1024 },
        { width: 390, height: 844 },
      ]) {
        await page.setViewportSize(vp);
        const metrics = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        }));
        expect(metrics.sw, `overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(
          metrics.iw + 1,
        );
      }
      await assertNoAxeViolations(page, 'tips narrow');

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    } finally {
      await cleanup();
    }
  });
});

test.describe('私人站 /tips/ 空目录降级', () => {
  const port = '14356';
  const baseURL = 'http://127.0.0.1:' + port;
  test.use({ baseURL });

  test('缺少 editorial/tips/ 时优雅返回 HTTP 200 空态且无报错', async ({ page, request }) => {
    const { db, start, cleanup } = await createPrivateEnv({
      prefix: 'optimal-tips-empty-',
      port,
      request,
    });
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      // The private reader intentionally ships no favicon.ico asset.
      if (msg.location().url === `${baseURL}/favicon.ico`) return;
      consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });

    db.close();
    await start();
    try {
      const response = await page.goto('/tips/');
      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { name: '手册目录尚未建立' })).toBeVisible();
      await assertNoAxeViolations(page, 'tips empty dir');
      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    } finally {
      await cleanup();
    }
  });
});
