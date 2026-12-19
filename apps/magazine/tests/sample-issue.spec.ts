import { mkdirSync } from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'apps/magazine/build/screenshots');
mkdirSync(SCREENSHOT_DIR, { recursive: true });

const ALL_WORK_SLUGS = [
  'tomato-chilling-comparison',
  'morning-route-two-streets',
  'paris-movable-seating',
  'paris-chairs-in-four-seasons',
] as const;

test.describe('P0 桌面杂志行为验收（A1–A5、排版与无障碍）', () => {
  test('A1: 从样刊副栏进入外链导读，跳到可控原站后连续后退两次恢复导读位置与原期次卡片', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const issueCode = await page
      .locator('[data-issue-code]')
      .first()
      .textContent();
    expect(issueCode?.trim()).toBe('第 01 期');

    const guideCard = page.locator('[data-issue-card="paris-movable-seating"]');
    await guideCard.scrollIntoViewIfNeeded();
    await expect(guideCard).toBeVisible();

    await guideCard.locator('h3 a').click();
    await expect(page).toHaveURL(/\/works\/paris-movable-seating\/$/);
    await expect(page.locator('h1')).toContainText(
      '坐下之前，人们把椅子挪了几厘米',
    );

    // Intercept external original URL with a controllable local test page
    const externalUrl = 'https://www.pps.org/article/movable-seating';
    await page.route(externalUrl, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: `<!doctype html><html lang="en"><head><title>Controllable Origin · Movable Seating</title></head><body><h1>Controllable Test Origin: Movable Seating</h1><p>Mocked external source for A1 back-navigation verification.</p></body></html>`,
      });
    });

    // Scroll to the primary external CTA on the guide page before navigating away
    const externalCta = page.locator('[data-external-primary-cta]');
    await externalCta.scrollIntoViewIfNeeded();
    await expect(externalCta).toBeVisible();
    await externalCta.click();

    await expect(page).toHaveURL(externalUrl);
    await expect(page.locator('h1')).toContainText('Controllable Test Origin');

    // Back #1: return to the external guide page
    await page.goBack();
    await expect(page).toHaveURL(/\/works\/paris-movable-seating\/$/);
    await expect(externalCta).toBeInViewport();

    // Back #2: return to Issue 01 Today page with original issue code and card visible
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('[data-issue-code]').first()).toHaveText(
      '第 01 期',
    );
    await expect(guideCard.locator('h3 a')).toBeInViewport();
  });

  for (const vp of [
    { name: '1440x900', width: 1440, height: 900 },
    { name: '1024x768', width: 1024, height: 768 },
  ]) {
    test(`A2 (${vp.name}): 键盘连续展开两条长旁注，说话者可见、无遮挡碰撞，收起后焦点仍可见`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/works/tomato-chilling-comparison/');

      const note1 = page.locator('[data-sidenote-id="note-pnas-panel"]');
      const note2 = page.locator('[data-sidenote-id="note-pnas-methylation"]');
      const sum1 = note1.locator('> summary');
      const sum2 = note2.locator('> summary');

      await sum1.focus();
      await page.keyboard.press('Enter');
      await expect(note1).toHaveAttribute('open', '');

      await sum2.focus();
      await page.keyboard.press('Space');
      await expect(note2).toHaveAttribute('open', '');

      await expect(note1.locator('.sidenote-speaker')).toHaveText('研究注记');
      await expect(note2.locator('.sidenote-speaker')).toHaveText('编辑旁注');
      await expect(note1.locator('.sidenote-body')).toBeVisible();
      await expect(note2.locator('.sidenote-body')).toBeVisible();

      // Verify zero geometric overlap between consecutive open sidenotes and adjacent prose
      const boxes = await page.evaluate(() => {
        const n1 = document.querySelector('[data-sidenote-id="note-pnas-panel"]');
        const n2 = document.querySelector(
          '[data-sidenote-id="note-pnas-methylation"]',
        );
        const prev = n1?.previousElementSibling;
        const next = n2?.nextElementSibling;
        if (!n1 || !n2 || !prev || !next) return null;
        return {
          prev: prev.getBoundingClientRect().toJSON(),
          n1: n1.getBoundingClientRect().toJSON(),
          n2: n2.getBoundingClientRect().toJSON(),
          next: next.getBoundingClientRect().toJSON(),
        };
      });

      expect(boxes).not.toBeNull();
      if (boxes) {
        expect(boxes.n1.top).toBeGreaterThanOrEqual(boxes.prev.bottom - 1);
        expect(boxes.n2.top).toBeGreaterThanOrEqual(boxes.n1.bottom - 1);
        expect(boxes.next.top).toBeGreaterThanOrEqual(boxes.n2.bottom - 1);
      }

      // Collapse second sidenote with keyboard and verify focus stays visible on its summary
      await sum2.focus();
      await page.keyboard.press('Enter');
      await expect(note2).not.toHaveAttribute('open', '');
      await expect(sum2).toBeFocused();
      const focusBox = await sum2.boundingBox();
      expect(focusBox).not.toBeNull();
      if (focusBox) {
        expect(focusBox.y).toBeGreaterThanOrEqual(0);
        expect(focusBox.y + focusBox.height).toBeLessThanOrEqual(vp.height);
      }
    });
  }

  test('A3: 长文中段切换 18/20px 字号和 1.7/1.8 行距时，原首个可见段落保持在视口内', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/works/tomato-chilling-comparison/');

    // Scroll to the middle of the article
    await page.evaluate(() => {
      const target = document.querySelectorAll('.prose > h2')[2];
      target?.scrollIntoView({ behavior: 'instant', block: 'start' });
      window.scrollBy(0, -60);
    });

    const getFirstVisibleParagraphText = () =>
      page.evaluate(() => {
        const blocks = Array.from(
          document.querySelectorAll(
            '.prose > p, .prose > h2, .prose > h3, .prose > blockquote, .prose > details.sidenote, .prose > ul, .prose > ol',
          ),
        );
        for (const el of blocks) {
          const rect = el.getBoundingClientRect();
          if (rect.bottom > 16 && rect.top < window.innerHeight) {
            return {
              text: (el.textContent ?? '').trim().slice(0, 32),
              top: rect.top,
              bottom: rect.bottom,
            };
          }
        }
        return null;
      });

    const before = await getFirstVisibleParagraphText();
    expect(before).not.toBeNull();

    // Open mid-article floating reading settings popover
    await page.locator('[data-floating-toggle]').click();
    const popover = page.locator('#floating-prefs-popover');
    await expect(popover).toBeVisible();

    // Switch font size 20 -> 18px
    await popover
      .locator('[data-pref-key="fontSize"][data-pref-value="18"]')
      .click();
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.querySelector('.prose')!).fontSize,
      ),
    ).toBe('18px');

    const isStillVisible = async (snippet: string) =>
      page.evaluate((targetSnippet) => {
        const blocks = Array.from(
          document.querySelectorAll(
            '.prose > p, .prose > h2, .prose > h3, .prose > blockquote, .prose > details.sidenote, .prose > ul, .prose > ol',
          ),
        );
        const found = blocks.find((el) =>
          (el.textContent ?? '').trim().startsWith(targetSnippet),
        );
        if (!found) return false;
        const rect = found.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      }, snippet);

    expect(await isStillVisible(before!.text)).toBe(true);

    // Switch line-height 1.8 -> 1.7
    await popover
      .locator('[data-pref-key="lineHeight"][data-pref-value="1.7"]')
      .click();
    expect(await isStillVisible(before!.text)).toBe(true);

    // Switch back to 20px and 1.8
    await popover
      .locator('[data-pref-key="fontSize"][data-pref-value="20"]')
      .click();
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.querySelector('.prose')!).fontSize,
      ),
    ).toBe('20px');
    expect(await isStillVisible(before!.text)).toBe(true);

    await popover
      .locator('[data-pref-key="lineHeight"][data-pref-value="1.8"]')
      .click();
    expect(await isStillVisible(before!.text)).toBe(true);
  });

  test('A4: 手选夜读后重载时检查文档就绪阶段的底色；存储被拒绝时本页仍能改字号与夜读', async ({
    browser,
  }) => {
    // Part 1: Night mode reload without first-frame white flash
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      colorScheme: 'light',
    });
    const page = await context.newPage();

    await page.addInitScript(() => {
      const records: Array<{ stage: string; theme: string | undefined; bg: string }> =
        [];
      (window as unknown as Record<string, unknown>).__firstFrameAudit = records;

      const snapshot = (stage: string) => {
        const bg = getComputedStyle(document.documentElement).backgroundColor;
        records.push({
          stage,
          theme: document.documentElement.dataset.theme,
          bg,
        });
      };

      document.addEventListener('readystatechange', () => {
        if (document.readyState === 'interactive') {
          snapshot('interactive');
        }
      });
      document.addEventListener('DOMContentLoaded', () => {
        snapshot('DOMContentLoaded');
      });
    });

    await page.goto('/works/tomato-chilling-comparison/');
    await page.locator('[data-theme-choice="dark"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.reload();

    const audit = await page.evaluate(
      () =>
        (
          window as unknown as {
            __firstFrameAudit?: Array<{
              stage: string;
              theme?: string;
              bg: string;
            }>;
          }
        ).__firstFrameAudit ?? [],
    );
    expect(audit.length).toBeGreaterThanOrEqual(1);
    for (const sample of audit) {
      expect(sample.theme).toBe('dark');
      expect(sample.bg).toBe('rgb(28, 32, 31)');
    }
    await context.close();

    // Part 2: Blocked localStorage must not crash or break in-page controls
    const blockedContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    await blockedContext.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('Storage disabled in test', 'SecurityError');
        },
      });
    });
    const blockedPage = await blockedContext.newPage();
    const pageErrors: Error[] = [];
    blockedPage.on('pageerror', (err) => pageErrors.push(err));

    await blockedPage.goto('/works/tomato-chilling-comparison/');
    await blockedPage.locator('[data-theme-choice="dark"]').click();
    await expect(blockedPage.locator('html')).toHaveAttribute(
      'data-theme',
      'dark',
    );

    const prefsPanel = blockedPage.locator('[data-reading-prefs]');
    await prefsPanel.locator('> summary').click();
    await prefsPanel
      .locator('[data-pref-key="fontSize"][data-pref-value="18"]')
      .click();
    await expect(blockedPage.locator('html')).toHaveAttribute(
      'data-font-size',
      '18',
    );
    await expect(
      blockedPage.locator('[data-prefs-status]'),
    ).toContainText('仅对当前页面生效');
    expect(pageErrors).toHaveLength(0);
    await blockedContext.close();
  });

  test('A5: 禁用脚本、图片阻断与加载后断网均不影响正文、目录、旁注与出处阅读', async ({
    browser,
  }) => {
    // 1. JavaScript disabled across Today + all works
    const noJsContext = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 1440, height: 900 },
    });
    const noJsPage = await noJsContext.newPage();

    await noJsPage.goto('/');
    await expect(noJsPage.locator('h1')).toContainText('买回家的成熟番茄');

    await noJsPage.locator('h1 a').click();
    await expect(noJsPage).toHaveURL(/\/works\/tomato-chilling-comparison\/$/);

    // Native TOC & native sidenote work with zero JS
    const toc = noJsPage.locator('.toc-drawer');
    await toc.locator('> summary').click();
    await expect(toc).toHaveAttribute('open', '');
    await toc.locator('a[href="#sources"]').click();
    await expect(noJsPage.locator('#sources')).toBeVisible();

    const sidenote = noJsPage.locator('[data-sidenote-id="note-pnas-panel"]');
    await sidenote.locator('> summary').click();
    await expect(sidenote).toHaveAttribute('open', '');
    await expect(sidenote.locator('.sidenote-body')).toBeVisible();

    // External guide remains reachable and readable with no JS
    await noJsPage.goto('/works/paris-movable-seating/');
    await expect(
      noJsPage.locator('[data-external-primary-cta]'),
    ).toHaveAttribute('href', 'https://www.pps.org/article/movable-seating');
    await noJsContext.close();

    // 2. Blocked images preserve alt, caption, credit, and readable prose
    const noImgContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const noImgPage = await noImgContext.newPage();
    await noImgPage.route('**/*.jpg', (route) => route.abort());

    await noImgPage.goto('/works/tomato-chilling-comparison/');
    await expect(noImgPage.locator('h1')).toBeVisible();
    await expect(noImgPage.locator('.article-cover figcaption')).toContainText(
      '摄影：WordRidden',
    );
    await expect(noImgPage.locator('.prose')).toContainText(
      '周一傍晚在菜市场挑回几颗红透的番茄',
    );

    // 3. Offline after load: loaded prose and native controls keep working
    await noImgContext.setOffline(true);
    const offlineNote = noImgPage.locator(
      '[data-sidenote-id="note-comparison-habit"]',
    );
    await offlineNote.locator('> summary').click();
    await expect(offlineNote).toHaveAttribute('open', '');
    await noImgContext.close();
  });

  test('A5: 封面仍在加载时能读正文和打开目录', async ({ page }) => {
    let releaseImage!: () => void;
    const imageGate = new Promise<void>((resolve) => { releaseImage = resolve; });
    await page.route('**/tomato-vine-wood.jpg', async (route) => {
      await imageGate;
      await route.continue();
    });
    const cover = page.locator('.article-cover img');
    try {
      await page.goto('/works/tomato-chilling-comparison/', { waitUntil: 'domcontentloaded' });
      expect(await cover.evaluate((img: HTMLImageElement) => img.complete)).toBe(false);
      await expect(page.locator('.prose')).toContainText('周一傍晚在菜市场');
      await page.locator('.toc-drawer > summary').click();
      await expect(page.locator('.toc-drawer a[href="#sources"]')).toBeVisible();
    } finally {
      releaseImage();
    }
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test('视口回流（1440×900 / 1024×768 / 320px 等效缩放）与文本间距覆盖无整页横滚', async ({
    page,
  }) => {
    const routes = ['/', ...ALL_WORK_SLUGS.map((s) => `/works/${s}/`)];
    const viewports = [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 320, height: 720 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of routes) {
        await page.goto(route);
        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          metrics.scrollWidth,
          `${route} at ${vp.width}x${vp.height} should not horizontally overflow`,
        ).toBeLessThanOrEqual(metrics.innerWidth + 1);
      }
    }

    // Verify 200% font scaling + WCAG 1.4.12 text-spacing override on lead article
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/works/tomato-chilling-comparison/');
    await page.addStyleTag({
      content: `
        html { font-size: 200% !important; }
        body, p, li, summary {
          line-height: 1.5 !important;
          letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important;
        }
        p { margin-bottom: 2em !important; }
      `,
    });

    const spacingOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(spacingOverflow.scrollWidth).toBeLessThanOrEqual(
      spacingOverflow.innerWidth + 1,
    );
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.article-byline')).toBeVisible();
  });

  test('前后篇切换、目录、无障碍扫描（日间与夜读）均通过且无严重违规', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Walk forward through all 4 works via prev/next pager
    await page.goto('/works/tomato-chilling-comparison/');
    await page.locator('.issue-pager a[rel="next"]').click();
    await expect(page).toHaveURL(/\/works\/morning-route-two-streets\/$/);

    await page.locator('.issue-pager a[rel="next"]').click();
    await expect(page).toHaveURL(/\/works\/paris-movable-seating\/$/);

    await page.locator('.issue-pager a[rel="next"]').click();
    await expect(page).toHaveURL(/\/works\/paris-chairs-in-four-seasons\/$/);

    // Step backward once
    await page.locator('.issue-pager a[rel="prev"]').click();
    await expect(page).toHaveURL(/\/works\/paris-movable-seating\/$/);

    // Axe accessibility checks in Day and Night themes across key pages
    const routes = ['/', ...ALL_WORK_SLUGS.map((s) => `/works/${s}/`)];
    for (const theme of ['light', 'dark'] as const) {
      for (const route of routes) {
        await page.goto(route);
        await page.locator(`[data-theme-choice="${theme}"]`).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

        const axeResults = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
          .analyze();

        expect(
          axeResults.violations,
          `Axe violations on ${route} (${theme}): ${JSON.stringify(
            axeResults.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
          )}`,
        ).toEqual([]);
      }
    }
  });

  test('生成关键页面截图供复核', async ({ page }) => {
    const waitForImages = () =>
      page.evaluate(async () => {
        const imgs = Array.from(document.querySelectorAll('img'));
        await Promise.all(
          imgs.map((img) =>
            img.complete
              ? Promise.resolve()
              : new Promise((res) => {
                  img.addEventListener('load', res, { once: true });
                  img.addEventListener('error', res, { once: true });
                }),
          ),
        );
      });

    // 1. Today page 1440x900 Day
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.locator('[data-theme-choice="light"]').click();
    await waitForImages();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-today-1440x900-day.png'),
      fullPage: true,
    });

    // 2. Today page 1024x768 Day
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/');
    await waitForImages();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '02-today-1024x768-day.png'),
      fullPage: true,
    });

    // 3. Lead tomato research header + cover 1440x900 Day
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/works/tomato-chilling-comparison/');
    await page.locator('[data-theme-choice="light"]').click();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '03-tomato-research-1440x900-day.png'),
      fullPage: false,
    });

    // 4. Tomato consecutive sidenotes open + chart viewport
    await page.locator('[data-sidenote-id="note-pnas-panel"] > summary').click();
    await page
      .locator('[data-sidenote-id="note-pnas-methylation"] > summary')
      .click();
    await page
      .locator('[data-sidenote-id="note-pnas-panel"]')
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '04-tomato-sidenotes-1440x900-day.png'),
      fullPage: false,
    });

    // 5. Tomato chart & Night Mode 1440x900
    await page.locator('[data-theme-choice="dark"]').click();
    await page.locator('#tomato-timeline-band').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '05-tomato-chart-night-1440x900.png'),
      fullPage: false,
    });

    // 6. Pure-text no-image essay Day
    await page.goto('/works/morning-route-two-streets/');
    await page.locator('[data-theme-choice="light"]').click();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '06-essay-text-only-1440x900.png'),
      fullPage: false,
    });

    // 7. External curated guide Day
    await page.goto('/works/paris-movable-seating/');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '07-external-guide-1440x900.png'),
      fullPage: false,
    });

    // 8. Photo story gallery Day (scroll to Plate I)
    await page.goto('/works/paris-chairs-in-four-seasons/');
    await page.locator('#plate-01').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '08-photo-story-1440x900.png'),
      fullPage: false,
    });
  });
});
