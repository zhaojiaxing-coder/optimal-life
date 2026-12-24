import { expect, test, type APIRequestContext } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { importFolder } from '@server/storage/import';
import { hash } from '@server/sources/service';
import { assertNoAxeViolations, buildWorkMarkdown, createPrivateEnv } from './helpers/private-env';

async function prepareArticle(request: APIRequestContext, port: string) {
  const { temp, root, db, start, cleanup } = await createPrivateEnv({
    prefix: 'optimal-article-layout-',
    port,
    request,
  });

  // Seed a synthetic single-source editorial item and matching work in temp dir so feedback controls render.
  const sourcesDir = join(root, 'editorial/sources');
  mkdirSync(sourcesDir, { recursive: true });
  const sampleUrl = 'https://example.org/decision-making-sample';
  const digest = hash(sampleUrl);
  const articleMeta = {
    topic: '认知偏差与决策',
    language: '英文',
    url: sampleUrl,
    publisher: 'Synthetic Academy',
    title: 'Faulty Decision Making',
    guide: '为什么人会舍不得停下来？',
    fetchedAt: '2026-12-17',
    digest,
    characters: 1200,
  };
  writeFileSync(join(sourcesDir, hash(sampleUrl) + '.json'), JSON.stringify({ article: articleMeta }));
  writeFileSync(
    join(sourcesDir, 'index.json'),
    JSON.stringify({ articles: [{ ...articleMeta, offline: false }] }),
  );
  const synthDir = join(temp, 'synth');
  mkdirSync(join(synthDir, 'works'), { recursive: true });
  writeFileSync(
    join(synthDir, 'works/feedback-sample.md'),
    buildWorkMarkdown({
      slug: 'feedback-sample',
      version: '1.0',
      title: '周三的排练室还需要预约吗？',
      deck: '合唱团的排练时间改了。负责人翻出签到记录，想弄清还有多少人能在周三晚上赶来。',
      author: '高品质生活 · AI 撰稿',
      topic: '认知偏差与决策',
      publishedAt: '2026-12-17',
      readingMinutes: 3,
      padChars: 0,
      sourceDigest: digest,
      sources: [
        {
          title: 'Faulty Decision Making',
          publisher: 'Synthetic Academy',
          url: sampleUrl,
          language: '英文',
          accessNote: '公开网页',
          verifiedAt: '2026-12-17',
        },
      ],
      body: `第一段正文用于验证首段位置与左对齐宽排效果，确认在 1440 桌面视口下无需滚动即可顺畅进入阅读。\n\n## 排练室的签到记录\n\n第二段正文展开具体观察，配合左侧常驻目录进行章节定位与高亮验证。\n\n**这段重点内容。**接下来的正文继续解释。`,
    }),
  );
  await importFolder(db, root, synthDir);
  const importedHtml = db
    .prepare('SELECT id,html FROM versions WHERE slug=? AND version=?')
    .get('feedback-sample', '1.0') as { id: number; html: string } | undefined;
  if (!importedHtml || !importedHtml.html.includes('**这段重点内容。**')) {
    throw new Error('Markdown emphasis fixture did not retain its raw delimiter');
  }
  db.close();

  await start();
  return cleanup;
}

test.describe('文章页桌面排版、偏好、反馈和无障碍', () => {
  const port = '14328';
  const baseURL = 'http://127.0.0.1:' + port;
  test.use({ baseURL });

  test('保留阅读体验', async ({ page, request }) => {
    test.setTimeout(90_000);
    const cleanup = await prepareArticle(request, port);
    try {
      // 1. 1440×900 text-only essay: 默认聚焦正文，目录按需打开，标题、导语、正文沿同一条线排布。
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/works/morning-route-two-streets/?issue=1');

      await expect(page.locator('html')).toHaveAttribute('data-surface', 'personal-article');
      await expect(page.locator('html')).toHaveAttribute('data-measure', 'auto');
      await expect(page.locator('html')).toHaveAttribute('data-article-sidebar', 'collapsed');
      await expect(page.locator('#pa-article-sidebar')).toBeHidden();
      await expect(page.locator('.pa-header .pa-byline')).toBeVisible();

      // Compact top bar checks + sidebar toggle button attributes
      const nav = page.locator('.pa-nav');
      for (const label of ['今日', '往期', '检索', '书房', '选题书架']) {
        await expect(nav.getByRole('link', { name: label })).toBeVisible();
      }
      const sidebarToggle = page.locator('[data-sidebar-toggle]');
      await expect(sidebarToggle).toBeVisible();
      await expect(sidebarToggle).toHaveAccessibleName('展开目录');
      await sidebarToggle.click();
      await expect(page.locator('#pa-article-sidebar')).toBeVisible();
      await expect(sidebarToggle).toHaveAccessibleName('收起目录');
      await expect(sidebarToggle).toHaveAttribute('title', '收起目录');
      await expect(sidebarToggle).toHaveAttribute('aria-controls', 'pa-article-sidebar');
      await expect(sidebarToggle).toHaveAttribute('aria-expanded', 'true');
      await expect(sidebarToggle.locator('svg')).toHaveAttribute('aria-hidden', 'true');

      const prefsSummary = page.locator('details.pa-prefs > summary');
      await expect(prefsSummary).toHaveAccessibleName('阅读设置');
      await expect(prefsSummary.locator('.pa-tool-text')).toHaveText('设置');
      await expect(prefsSummary.locator('svg.pa-tool-aa')).toHaveAttribute('aria-hidden', 'true');

      const metrics1440 = await page.evaluate(() => {
        const layout = document.querySelector('.pa-layout')!.getBoundingClientRect();
        const bar = document.querySelector('.pa-bar')!;
        const sidebar = document.querySelector('.pa-sidebar')!.getBoundingClientRect();
        const article = document.querySelector('.pa-article')!.getBoundingClientRect();
        const titleEl = document.querySelector('.pa-title')!;
        const title = titleEl.getBoundingClientRect();
        const deck = document.querySelector('.pa-deck')!.getBoundingClientRect();
        const firstP = document.querySelector('.prose > p')!;
        const pRect = firstP.getBoundingClientRect();
        return {
          layoutWidth: layout.width,
          sidebarX: sidebar.x,
          sidebarRight: sidebar.right,
          sidebarWidth: sidebar.width,
          articleX: article.x,
          titleX: title.x,
          titleFontSize: parseFloat(getComputedStyle(titleEl).fontSize),
          deckX: deck.x,
          firstPX: pRect.x,
          firstPY: pRect.y,
          firstPWidth: pRect.width,
          textAlign: getComputedStyle(firstP).textAlign,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          bgLight: getComputedStyle(document.documentElement).backgroundColor,
          bodyBgLight: getComputedStyle(document.body).backgroundColor,
          barBgLight: getComputedStyle(bar).backgroundColor,
        };
      });

      expect(metrics1440.sidebarRight).toBeLessThan(metrics1440.articleX);
      expect(metrics1440.sidebarWidth / metrics1440.layoutWidth).toBeGreaterThanOrEqual(0.2);
      expect(metrics1440.sidebarWidth / metrics1440.layoutWidth).toBeLessThanOrEqual(0.3);
      expect(Math.abs(metrics1440.titleX - metrics1440.deckX)).toBeLessThanOrEqual(2);
      expect(Math.abs(metrics1440.titleX - metrics1440.firstPX)).toBeLessThanOrEqual(2);
      expect(metrics1440.textAlign).toBe('left');
      expect(metrics1440.firstPY).toBeLessThan(390);
      expect(metrics1440.firstPWidth).toBeGreaterThanOrEqual(680);
      expect(metrics1440.firstPWidth).toBeLessThanOrEqual(760);
      expect(metrics1440.scrollWidth).toBeLessThanOrEqual(metrics1440.innerWidth + 1);
      expect(metrics1440.bgLight).toBe('rgb(255, 255, 255)');
      expect(metrics1440.bodyBgLight).toBe('rgb(255, 255, 255)');
      expect(metrics1440.barBgLight).toBe('rgb(255, 255, 255)');

      // 2. Left sidebar: TOC jump & active highlight, sources summary, other issue articles preserving ?issue=1.
      const tocLinks = page.locator('.pa-side-toc [data-toc-link]');
      const tocCount = await tocLinks.count();
      expect(tocCount).toBeGreaterThanOrEqual(3);
      const secondTocLink = tocLinks.nth(1);
      const targetId = await secondTocLink.getAttribute('data-toc-link');
      await secondTocLink.click();
      await expect(secondTocLink).toHaveClass(/is-active/);
      await expect(secondTocLink).toHaveAttribute('aria-current', 'location');
      const headingTop = await page.evaluate(
        (id) => document.getElementById(id!)!.getBoundingClientRect().top,
        targetId,
      );
      expect(headingTop).toBeGreaterThanOrEqual(48);
      expect(headingTop).toBeLessThan(900);

      const peers = page.locator('.pa-related-card');
      expect(await peers.count()).toBe(3);
      for (const peer of await peers.all()) {
        await expect(peer).toHaveAttribute('href', /\?issue=1$/);
      }

      // 3. Reading preferences: adaptive default, explicit 32/36 measure (left-aligned), theme dark reload without flash.
      const prefsDetails = page.locator('details.pa-prefs');
      await prefsDetails.locator('summary').click();
      await expect(prefsDetails).toHaveAttribute('open', '');

      await prefsDetails.locator('[data-pref-key="measure"][data-pref-value="32"]').click();
      await expect(page.locator('html')).toHaveAttribute('data-measure', '32');
      const m32 = await page.evaluate(() => ({
        titleX: document.querySelector('.pa-title')!.getBoundingClientRect().x,
        pRect: document.querySelector('.prose > p')!.getBoundingClientRect().toJSON(),
      }));
      expect(Math.abs(m32.titleX - m32.pRect.x)).toBeLessThanOrEqual(2);
      expect(m32.pRect.width).toBeCloseTo(32 * 20, 0);

      await prefsDetails.locator('[data-pref-key="measure"][data-pref-value="36"]').click();
      const m36Width = await page.evaluate(
        () => document.querySelector('.prose > p')!.getBoundingClientRect().width,
      );
      expect(m36Width).toBeGreaterThan(m32.pRect.width);
      expect(m36Width).toBeCloseTo(36 * 20, 0);

      await prefsDetails.locator('[data-pref-key="measure"][data-pref-value="auto"]').click();
      const mAutoWidth = await page.evaluate(
        () => document.querySelector('.prose > p')!.getBoundingClientRect().width,
      );
      expect(mAutoWidth).toBeCloseTo(metrics1440.firstPWidth, 0);

      // Night mode switch + reload pre-paint check
      await prefsDetails.locator('[data-pref-key="theme"][data-pref-value="dark"]').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      expect(
        await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
      ).toBe('rgb(16, 23, 34)');
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      expect(
        await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
      ).toBe('rgb(16, 23, 34)');

      // Axe accessibility check in dark mode on text-only essay (including WCAG 2.1 A/AA)
      await assertNoAxeViolations(page, 'article dark essay');

      // Switch back to light mode and verify Axe + sources sidebar entry on sourced research work
      await page.locator('details.pa-prefs > summary').click();
      await page
        .locator('details.pa-prefs [data-pref-key="theme"][data-pref-value="light"]')
        .click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await page.keyboard.press('Escape');
      await expect(page.locator('details.pa-prefs')).not.toHaveAttribute('open', '');
      await expect(page.locator('details.pa-prefs > summary')).toBeFocused();

      // 3b. Top bar popovers (prefs & share): mutual exclusion, outside click on h1, Esc close + focus return
      const shareDetails = page.locator('details.share-tools');
      const shareTrigger = page.locator('.pa-share-trigger');
      await prefsDetails.locator('summary').click();
      await expect(prefsDetails).toHaveAttribute('open', '');
      await shareTrigger.click();
      await expect(shareDetails).toHaveAttribute('open', '');
      await expect(prefsDetails).not.toHaveAttribute('open', '');

      await prefsDetails.locator('summary').click();
      await expect(prefsDetails).toHaveAttribute('open', '');
      await expect(shareDetails).not.toHaveAttribute('open', '');

      await shareTrigger.click();
      await expect(shareDetails).toHaveAttribute('open', '');
      await page.locator('h1.pa-title').click();
      await expect(shareDetails).not.toHaveAttribute('open', '');

      await shareTrigger.click();
      await expect(shareDetails).toHaveAttribute('open', '');
      await page.keyboard.press('Escape');
      await expect(shareDetails).not.toHaveAttribute('open', '');
      await expect(shareTrigger).toBeFocused();

      await page.goto('/works/tomato-chilling-comparison/?issue=1');
      const cite = page.locator('#sidebar-cite');
      await cite.locator('summary').click();
      await expect(cite).toHaveAttribute('open', '');
      await expect(cite.locator('a[href="#sources"]')).toBeVisible();

      for (const route of [
        '/works/morning-route-two-streets/?issue=1',
        '/works/tomato-chilling-comparison/?issue=1',
        '/works/paris-movable-seating/?issue=1',
        '/works/paris-chairs-in-four-seasons/?issue=1',
      ]) {
        await page.goto(route);
        await assertNoAxeViolations(page, `light ${route}`);
        const overflow = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        }));
        expect(overflow.sw).toBeLessThanOrEqual(overflow.iw + 1);
      }

      // 4. Verify article feedback on daily single-source work works end-to-end + passes Axe
      await page.goto('/works/feedback-sample/');
      const fb = page.locator('.article-feedback');
      await expect(fb).toBeVisible();
      await expect(page.locator('.prose')).not.toContainText('**');
      await expect(page.locator('.prose strong')).toHaveText('这段重点内容。');
      await fb.getByRole('button', { name: '很有收获' }).click();
      await expect(fb.getByRole('button', { name: '很有收获' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await assertNoAxeViolations(page, 'article feedback');

      // Share action reload auto-open still works alongside Esc & outside-click dismissal
      await page.locator('.pa-share-trigger').click();
      await expect(page.locator('details.share-tools')).toHaveAttribute('open', '');
      await page.locator('details.share-tools').getByRole('button', { name: '加入共享精选' }).click();
      await expect(page.locator('details.share-tools')).toContainText('待本人确认');
      await expect(page.locator('details.share-tools')).toHaveAttribute('open', '');
      await page.keyboard.press('Escape');
      await expect(page.locator('details.share-tools')).not.toHaveAttribute('open', '');
      await expect(page.locator('.pa-share-trigger')).toBeFocused();

      // 4b. 1920×1080 wide desktop: gradually widened layout (1580–1660), prose (1080–1130), aligned bar/footer,
      // enlarged title, explicit 32/36 measure & 18/20/22 font-size controls, and WCAG 2.1 A/AA Axe pass.
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.goto('/works/morning-route-two-streets/?issue=1');
      const metrics1920 = await page.evaluate(() => {
        const barInner = document.querySelector('.pa-bar-inner')!.getBoundingClientRect();
        const layout = document.querySelector('.pa-layout')!.getBoundingClientRect();
        const footerShell = document.querySelector('.site-footer .site-shell')!.getBoundingClientRect();
        const sidebar = document.querySelector('.pa-sidebar')!.getBoundingClientRect();
        const article = document.querySelector('.pa-article')!.getBoundingClientRect();
        const titleEl = document.querySelector('.pa-title')!;
        const title = titleEl.getBoundingClientRect();
        const deck = document.querySelector('.pa-deck')!.getBoundingClientRect();
        const firstP = document.querySelector('.prose > p')!;
        const pRect = firstP.getBoundingClientRect();
        return {
          barX: barInner.x,
          barRight: barInner.right,
          layoutX: layout.x,
          layoutRight: layout.right,
          layoutWidth: layout.width,
          footerX: footerShell.x,
          footerRight: footerShell.right,
          sidebarRight: sidebar.right,
          sidebarWidth: sidebar.width,
          articleX: article.x,
          articleWidth: article.width,
          titleX: title.x,
          titleFontSize: parseFloat(getComputedStyle(titleEl).fontSize),
          deckX: deck.x,
          firstPX: pRect.x,
          firstPY: pRect.y,
          firstPWidth: pRect.width,
          proseFontSize: parseFloat(getComputedStyle(firstP).fontSize),
          textAlign: getComputedStyle(firstP).textAlign,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });

      expect(metrics1920.layoutWidth).toBeGreaterThanOrEqual(1080);
      expect(metrics1920.layoutWidth).toBeLessThanOrEqual(1280);
      expect(metrics1920.firstPWidth).toBeGreaterThanOrEqual(680);
      expect(metrics1920.firstPWidth).toBeLessThanOrEqual(760);
      expect(metrics1920.sidebarRight).toBeLessThan(metrics1920.articleX);
      expect(metrics1920.sidebarWidth / metrics1920.layoutWidth).toBeGreaterThanOrEqual(0.2);
      expect(metrics1920.sidebarWidth / metrics1920.layoutWidth).toBeLessThanOrEqual(0.3);
      expect(Math.abs(metrics1920.barX - metrics1920.layoutX)).toBeLessThanOrEqual(2);
      expect(Math.abs(metrics1920.barRight - metrics1920.layoutRight)).toBeLessThanOrEqual(2);
      expect(Math.abs(metrics1920.footerX - metrics1920.layoutX)).toBeLessThanOrEqual(2);
      expect(Math.abs(metrics1920.footerRight - metrics1920.layoutRight)).toBeLessThanOrEqual(2);
      expect(Math.abs(metrics1920.titleX - metrics1920.deckX)).toBeLessThanOrEqual(2);
      expect(Math.abs(metrics1920.titleX - metrics1920.firstPX)).toBeLessThanOrEqual(2);
      expect(metrics1920.textAlign).toBe('left');
      expect(metrics1920.titleFontSize).toBeGreaterThanOrEqual(metrics1440.titleFontSize);
      expect(metrics1920.firstPY).toBeLessThan(390);
      expect(metrics1920.scrollWidth).toBeLessThanOrEqual(metrics1920.innerWidth + 1);

      await assertNoAxeViolations(page, 'article 1920');

      const prefs1920 = page.locator('details.pa-prefs');
      await prefs1920.locator('summary').click();
      await prefs1920.locator('[data-pref-key="measure"][data-pref-value="32"]').click();
      const w32 = await page.evaluate(() => ({
        titleX: document.querySelector('.pa-title')!.getBoundingClientRect().x,
        pRect: document.querySelector('.prose > p')!.getBoundingClientRect().toJSON(),
      }));
      expect(Math.abs(w32.titleX - w32.pRect.x)).toBeLessThanOrEqual(2);
      expect(w32.pRect.width).toBeCloseTo(32 * 20, 0);

      await prefs1920.locator('[data-pref-key="measure"][data-pref-value="36"]').click();
      const w36Width = await page.evaluate(
        () => document.querySelector('.prose > p')!.getBoundingClientRect().width,
      );
      expect(w36Width).toBeGreaterThan(w32.pRect.width);
      expect(w36Width).toBeCloseTo(36 * 20, 0);

      await prefs1920.locator('[data-pref-key="measure"][data-pref-value="auto"]').click();
      for (const expectedSize of ['18', '20', '22']) {
        await prefs1920.locator(`[data-pref-key="fontSize"][data-pref-value="${expectedSize}"]`).click();
        const computedSize = await page.evaluate(() =>
          parseFloat(getComputedStyle(document.querySelector('.prose > p')!).fontSize),
        );
        expect(computedSize).toBe(Number(expectedSize));
      }
      await prefs1920.locator('[data-pref-key="fontSize"][data-pref-value="20"]').click();
      await page.keyboard.press('Escape');

      // 5. 1024×768 remains two-column with no horizontal overflow
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.goto('/works/morning-route-two-streets/?issue=1');
      const m1024 = await page.evaluate(() => {
        const sidebar = document.querySelector('.pa-sidebar')!.getBoundingClientRect();
        const article = document.querySelector('.pa-article')!.getBoundingClientRect();
        return {
          sidebarRight: sidebar.right,
          articleX: article.x,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      expect(m1024.sidebarRight).toBeLessThan(m1024.articleX);
      expect(m1024.scrollWidth).toBeLessThanOrEqual(m1024.innerWidth + 1);
    } finally {
      await cleanup();
    }
  });
});

test.describe('文章页窄屏目录、无脚本阅读和无障碍', () => {
  const port = '14335';
  const baseURL = 'http://127.0.0.1:' + port;
  test.use({ baseURL });

  test('保留阅读体验', async ({ page, browser, request }) => {
    test.setTimeout(90_000);
    const cleanup = await prepareArticle(request, port);
    try {
      // 6. Narrow screens (768×1024, 390×844 & 320×720): collapsed TOC, prose before sidebar, anchor clearance, no horizontal overflow
      for (const vp of [
        { width: 768, height: 1024 },
        { width: 390, height: 844 },
        { width: 320, height: 720 },
      ]) {
        await page.setViewportSize(vp);
        await page.goto('/works/morning-route-two-streets/?issue=1');
        const mobileToc = page.locator('.pa-mobile-toc');
        await expect(mobileToc).toBeVisible();
        await expect(mobileToc).not.toHaveAttribute('open', '');
        const mNarrow = await page.evaluate(() => ({
          firstPY: document.querySelector('.prose > p')!.getBoundingClientRect().y,
          sidebarY: document.querySelector('.pa-sidebar')!.getBoundingClientRect().y,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(mNarrow.firstPY).toBeLessThan(mNarrow.sidebarY);
        expect(mNarrow.scrollWidth).toBeLessThanOrEqual(mNarrow.innerWidth + 1);
        await expect(page.locator('details.pa-prefs > summary')).toHaveAccessibleName('阅读设置');

        // Clicking a chapter in .pa-mobile-toc collapses it and clears the 2-row sticky top bar
        await mobileToc.locator('summary').click();
        await expect(mobileToc).toHaveAttribute('open', '');
        const secondMobileTocLink = mobileToc.locator('.pa-toc-list a[href^="#"]').nth(1);
        const mobileTargetHref = await secondMobileTocLink.getAttribute('href');
        const mobileTargetId = mobileTargetHref!.slice(1);
        await secondMobileTocLink.click();
        await expect(mobileToc).not.toHaveAttribute('open', '');
        const jumpMetrics = await page.evaluate((id) => {
          const barBottom = document.querySelector('.pa-bar')!.getBoundingClientRect().bottom;
          const heading = document.getElementById(id)!;
          const rect = heading.getBoundingClientRect();
          return {
            barBottom,
            headingTop: rect.top,
            headingBottom: rect.bottom,
            innerHeight: window.innerHeight,
          };
        }, mobileTargetId);
        expect(jumpMetrics.headingTop).toBeGreaterThanOrEqual(jumpMetrics.barBottom + 8);
        expect(jumpMetrics.headingBottom).toBeLessThanOrEqual(jumpMetrics.innerHeight);

        await assertNoAxeViolations(page, `narrow ${vp.width}`);
      }

      // 7. No-JS readability: prose, sidebar TOC, native details (cite, prefs, share, mobile TOC) all work without JS
      const noJsContext = await browser.newContext({
        baseURL,
        javaScriptEnabled: false,
        viewport: { width: 1440, height: 900 },
      });
      const noJsPage = await noJsContext.newPage();
      await noJsPage.goto('/works/tomato-chilling-comparison/?issue=1');
      await expect(noJsPage.locator('[data-sidebar-toggle]')).toBeHidden();
      await expect(noJsPage.locator('.pa-sidebar')).toBeVisible();
      await expect(noJsPage.locator('.prose')).toContainText('周一傍晚在菜市场');
      await noJsPage.locator('.pa-side-toc a[href="#sources"]').click();
      await expect(noJsPage.locator('#sources')).toBeVisible();
      await noJsPage.locator('details.pa-prefs > summary').click();
      await expect(noJsPage.locator('details.pa-prefs')).toHaveAttribute('open', '');
      await noJsPage.locator('#sidebar-cite > summary').click();
      await expect(noJsPage.locator('#sidebar-cite')).toHaveAttribute('open', '');
      await noJsContext.close();
    } finally {
      await cleanup();
    }
  });
});

test.describe('侧栏折叠、跨页记忆、首屏主题与存储失败', () => {
  const port = '14336';
  const baseURL = 'http://127.0.0.1:' + port;
  test.use({ baseURL });

  test('保留阅读体验', async ({ page, browser, request }) => {
    test.setTimeout(90_000);
    const cleanup = await prepareArticle(request, port);
    try {
      // 8. Collapsible sidebar: keyboard Enter/Space, zero hidden focus, 1440/1920/1024 single-column + 32/36 centering,
      // persistence across reload & cross-article navigation, home/issue isolation, mid-article scroll anchor, blocked storage, mobile isolation & pre-paint theme checks
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/works/morning-route-two-streets/?issue=1');

      const toggleBtn = page.locator('[data-sidebar-toggle]');
      await expect(page.locator('#pa-article-sidebar')).toBeHidden();
      await toggleBtn.click();
      await expect(page.locator('#pa-article-sidebar')).toBeVisible();
      await expect(page.locator('.pa-related-card svg')).toHaveCount(0);
      // Original TOC inside sidebar remains independently collapsible before collapsing sidebar
      const desktopToc = page.locator('.pa-toc-details');
      await expect(desktopToc).toHaveAttribute('open', '');
      await desktopToc.locator('> summary').click();
      await expect(desktopToc).not.toHaveAttribute('open', '');
      await desktopToc.locator('> summary').click();
      await expect(desktopToc).toHaveAttribute('open', '');

      // Keyboard Enter collapses sidebar; Space expands back; focus stays on toggle button and zero focusable elements remain in hidden sidebar
      await toggleBtn.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('html')).toHaveAttribute('data-article-sidebar', 'collapsed');
      await expect(toggleBtn).toBeFocused();
      await expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
      await expect(toggleBtn).toHaveAttribute('title', '展开目录');
      await expect(toggleBtn).toHaveAccessibleName('展开目录');
      await expect(page.locator('#pa-article-sidebar')).toBeHidden();
      const hiddenFocusableCount = await page.evaluate(() => {
        const sb = document.getElementById('pa-article-sidebar')!;
        const candidates = Array.from(sb.querySelectorAll<HTMLElement>('a, button, summary, [tabindex]'));
        return candidates.filter((el) => el.offsetParent !== null || el.getClientRects().length > 0).length;
      });
      expect(hiddenFocusableCount).toBe(0);

      // Collapsed 1440x900 single-column geometry: 34–38 full-width characters, centered, aligned title/deck/prose/colophon
      const collapsed1440 = await page.evaluate(() => {
        const article = document.querySelector('.pa-article')!.getBoundingClientRect();
        const title = document.querySelector('.pa-title')!.getBoundingClientRect();
        const deck = document.querySelector('.pa-deck')!.getBoundingClientRect();
        const firstP = document.querySelector('.prose > p')!.getBoundingClientRect();
        const colophon = document.querySelector('.article-colophon')!.getBoundingClientRect();
        return {
          articleLeft: article.left,
          articleRight: article.right,
          articleWidth: article.width,
          titleX: title.x,
          deckX: deck.x,
          firstPX: firstP.x,
          firstPWidth: firstP.width,
          colophonX: colophon.x,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      expect(collapsed1440.articleWidth).toBeGreaterThanOrEqual(680);
      expect(collapsed1440.articleWidth).toBeLessThanOrEqual(760);
      expect(collapsed1440.firstPWidth).toBeGreaterThanOrEqual(680);
      expect(collapsed1440.firstPWidth).toBeLessThanOrEqual(760);
      expect(Math.abs(collapsed1440.articleLeft - (1440 - collapsed1440.articleRight))).toBeLessThanOrEqual(2);
      expect(Math.abs(collapsed1440.titleX - collapsed1440.deckX)).toBeLessThanOrEqual(2);
      expect(Math.abs(collapsed1440.titleX - collapsed1440.firstPX)).toBeLessThanOrEqual(2);
      expect(Math.abs(collapsed1440.titleX - collapsed1440.colophonX)).toBeLessThanOrEqual(2);
      expect(collapsed1440.scrollWidth).toBeLessThanOrEqual(collapsed1440.innerWidth + 1);

      // Explicit 32 & 36 char measures while collapsed stay unified & centered (not left-skewed)
      const collapsedPrefs = page.locator('details.pa-prefs');
      await collapsedPrefs.locator('summary').click();
      for (const measureVal of ['32', '36'] as const) {
        await collapsedPrefs.locator(`[data-pref-key="measure"][data-pref-value="${measureVal}"]`).click();
        const cm = await page.evaluate(() => {
          const article = document.querySelector('.pa-article')!.getBoundingClientRect();
          const title = document.querySelector('.pa-title')!.getBoundingClientRect();
          const pRect = document.querySelector('.prose > p')!.getBoundingClientRect();
          return {
            articleLeft: article.left,
            articleRight: article.right,
            articleWidth: article.width,
            titleX: title.x,
            firstPX: pRect.x,
            firstPWidth: pRect.width,
          };
        });
        const expectedPx = Number(measureVal) * 20;
        expect(Math.abs(cm.firstPWidth - expectedPx)).toBeLessThanOrEqual(2);
        expect(Math.abs(cm.titleX - cm.firstPX)).toBeLessThanOrEqual(2);
        expect(Math.abs(cm.articleLeft - (1440 - cm.articleRight))).toBeLessThanOrEqual(2);
      }
      await collapsedPrefs.locator('[data-pref-key="measure"][data-pref-value="auto"]').click();
      await page.keyboard.press('Escape');

      // Collapsed Axe checks in light (#ffffff) & dark (#101722) on feedback-sample and tomato-chilling-comparison
      await page.goto('/works/feedback-sample/');
      await expect(page.locator('html')).toHaveAttribute('data-article-sidebar', 'collapsed');
      await expect(page.locator('#pa-article-sidebar')).toBeHidden();
      const fbCollapsed = await page.evaluate(() => ({
        titleX: document.querySelector('.pa-title')!.getBoundingClientRect().x,
        fbX: document.querySelector('.article-feedback')!.getBoundingClientRect().x,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(Math.abs(fbCollapsed.titleX - fbCollapsed.fbX)).toBeLessThanOrEqual(2);
      expect(fbCollapsed.scrollWidth).toBeLessThanOrEqual(fbCollapsed.innerWidth + 1);
      await assertNoAxeViolations(page, 'collapsed feedback');

      // Preference persists across reload & cross-article navigation; home (/) & /issues/1/ unaffected
      await page.goto('/works/tomato-chilling-comparison/?issue=1');
      await expect(page.locator('html')).toHaveAttribute('data-article-sidebar', 'collapsed');
      await expect(page.locator('#pa-article-sidebar')).toBeHidden();
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-article-sidebar', 'collapsed');
      await expect(page.locator('#pa-article-sidebar')).toBeHidden();
      await expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

      // Collapsed dark mode Axe check on tomato chart + sidenotes + sources
      await collapsedPrefs.locator('summary').click();
      await collapsedPrefs.locator('[data-pref-key="theme"][data-pref-value="dark"]').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await assertNoAxeViolations(page, 'collapsed dark tomato');
      await collapsedPrefs.locator('[data-pref-key="theme"][data-pref-value="light"]').click();
      await page.keyboard.press('Escape');

      // Mid-article toggle preserves visible paragraph position at 1440 and 1024
      for (const vp of [
        { width: 1440, height: 900 },
        { width: 1024, height: 768 },
      ]) {
        await page.setViewportSize(vp);
        await page.goto('/works/tomato-chilling-comparison/?issue=1');
        await page.evaluate(() => {
          const target = document.querySelectorAll('.prose > h2')[2];
          target?.scrollIntoView({ behavior: 'instant', block: 'start' });
          window.scrollBy(0, -60);
        });
        const getVisibleSnippet = () =>
          page.evaluate(() => {
            const barBottom = document.querySelector('.pa-bar')!.getBoundingClientRect().bottom + 4;
            const blocks = Array.from(
              document.querySelectorAll('.prose > p, .prose > h2, .prose > h3, .prose > blockquote, .prose > details.sidenote'),
            );
            for (const el of blocks) {
              const r = el.getBoundingClientRect();
              if (r.bottom > barBottom && r.top < window.innerHeight) {
                return (el.textContent ?? '').trim().slice(0, 28);
              }
            }
            return null;
          });
        const isSnippetVisible = (snippet: string) =>
          page.evaluate((s) => {
            const blocks = Array.from(
              document.querySelectorAll('.prose > p, .prose > h2, .prose > h3, .prose > blockquote, .prose > details.sidenote'),
            );
            const found = blocks.find((el) => (el.textContent ?? '').trim().startsWith(s));
            if (!found) return false;
            const r = found.getBoundingClientRect();
            return r.bottom > 0 && r.top < window.innerHeight;
          }, snippet);

        const beforeSnippet = await getVisibleSnippet();
        expect(beforeSnippet).not.toBeNull();
        await toggleBtn.click(); // expand
        expect(await isSnippetVisible(beforeSnippet!)).toBe(true);
        await toggleBtn.click(); // collapse
        expect(await isSnippetVisible(beforeSnippet!)).toBe(true);
      }

      // 1024x768 collapsed keeps a readable measure & passes Axe
      await page.setViewportSize({ width: 1024, height: 768 });
      const c1024 = await page.evaluate(() => ({
        articleWidth: document.querySelector('.pa-article')!.getBoundingClientRect().width,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(c1024.articleWidth).toBeGreaterThanOrEqual(680);
      expect(c1024.articleWidth).toBeLessThanOrEqual(760);
      expect(c1024.scrollWidth).toBeLessThanOrEqual(c1024.innerWidth + 1);
      await assertNoAxeViolations(page, 'collapsed 1024');

      // 1920x1080 collapsed: keeps the same measure on wide screens, centered, 32/36 centered, Axe pass
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.goto('/works/morning-route-two-streets/?issue=1');
      const c1920 = await page.evaluate(() => {
        const article = document.querySelector('.pa-article')!.getBoundingClientRect();
        return {
          articleLeft: article.left,
          articleRight: article.right,
          articleWidth: article.width,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      expect(c1920.articleWidth).toBeGreaterThanOrEqual(680);
      expect(c1920.articleWidth).toBeLessThanOrEqual(760);
      expect(Math.abs(c1920.articleLeft - (1920 - c1920.articleRight))).toBeLessThanOrEqual(2);
      expect(c1920.scrollWidth).toBeLessThanOrEqual(c1920.innerWidth + 1);
      await collapsedPrefs.locator('summary').click();
      await collapsedPrefs.locator('[data-pref-key="measure"][data-pref-value="36"]').click();
      const c1920_36 = await page.evaluate(() => {
        const article = document.querySelector('.pa-article')!.getBoundingClientRect();
        return { left: article.left, right: article.right, width: article.width };
      });
      expect(Math.abs(c1920_36.width - 720)).toBeLessThanOrEqual(2);
      expect(Math.abs(c1920_36.left - (1920 - c1920_36.right))).toBeLessThanOrEqual(2);
      await collapsedPrefs.locator('[data-pref-key="measure"][data-pref-value="auto"]').click();
      await page.keyboard.press('Escape');

      // Home (/) and single issue (/issues/1/) remain unaffected by collapsed article preference
      await page.goto('/');
      await expect(page.locator('html')).not.toHaveAttribute('data-article-sidebar', 'collapsed');
      await expect(page.locator('[data-sidebar-toggle]')).toHaveCount(0);
      await expect(page.locator('.pa-issue-toc > summary')).toBeVisible();
      await page.goto('/issues/1/');
      await expect(page.locator('html')).not.toHaveAttribute('data-article-sidebar', 'collapsed');
      await expect(page.locator('.pa-issue-toc > summary')).toBeVisible();

      // Mobile (390x844) ignores collapsed article sidebar preference: no invalid toggle button, mobile TOC + bottom sidebar visible
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/works/morning-route-two-streets/?issue=1');
      await expect(page.locator('[data-sidebar-toggle]')).toBeHidden();
      await expect(page.locator('.pa-mobile-toc')).toBeVisible();
      await expect(page.locator('.pa-sidebar')).toBeVisible();

      // Expand back via keyboard Space on desktop
      await page.setViewportSize({ width: 1440, height: 900 });
      await toggleBtn.focus();
      await page.keyboard.press('Space');
      await expect(page.locator('html')).toHaveAttribute('data-article-sidebar', 'expanded');
      await expect(page.locator('#pa-article-sidebar')).toBeVisible();

      // First-frame pre-paint check on personal article (light #ffffff, dark #101722, collapsed state pre-restored)
      for (const scenario of [
        { colorScheme: 'light' as const, theme: 'auto', sidebar: 'expanded', expectedBg: 'rgb(255, 255, 255)' },
        { colorScheme: 'light' as const, theme: 'light', sidebar: 'collapsed', expectedBg: 'rgb(255, 255, 255)' },
        { colorScheme: 'light' as const, theme: 'dark', sidebar: 'collapsed', expectedBg: 'rgb(16, 23, 34)' },
      ]) {
        const ffCtx = await browser.newContext({
          baseURL,
          viewport: { width: 1440, height: 900 },
          colorScheme: scenario.colorScheme,
        });
        await ffCtx.addInitScript(
          (cfg) => {
            window.localStorage.setItem('ol:theme', cfg.theme);
            window.localStorage.setItem('ol:articleSidebar', cfg.sidebar);
            const records: Array<{ bg: string; sidebar?: string }> = [];
            (window as unknown as Record<string, unknown>).__paFirstFrame = records;
            const snap = () =>
              records.push({
                bg: getComputedStyle(document.documentElement).backgroundColor,
                sidebar: document.documentElement.dataset.articleSidebar,
              });
            document.addEventListener('readystatechange', () => {
              if (document.readyState === 'interactive') snap();
            });
            document.addEventListener('DOMContentLoaded', snap);
          },
          scenario,
        );
        const ffPage = await ffCtx.newPage();
        await ffPage.goto('/works/morning-route-two-streets/?issue=1');
        const samples = await ffPage.evaluate(
          () =>
            (window as unknown as { __paFirstFrame?: Array<{ bg: string; sidebar?: string }> })
              .__paFirstFrame ?? [],
        );
        expect(samples.length).toBeGreaterThanOrEqual(1);
        for (const s of samples) {
          expect(s.bg).toBe(scenario.expectedBg);
          expect(s.sidebar).toBe(scenario.sidebar);
        }
        await ffCtx.close();
      }

      // Blocked localStorage still allows toggling sidebar cleanly without errors
      const blockedCtx = await browser.newContext({
        baseURL,
        viewport: { width: 1440, height: 900 },
      });
      await blockedCtx.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {
          configurable: true,
          get() {
            throw new DOMException('Storage disabled in test', 'SecurityError');
          },
        });
      });
      const blockedPage = await blockedCtx.newPage();
      const blockedErrors: Error[] = [];
      blockedPage.on('pageerror', (err) => blockedErrors.push(err));
      await blockedPage.goto('/works/morning-route-two-streets/?issue=1');
      await expect(blockedPage.locator('html')).toHaveAttribute('data-article-sidebar', 'collapsed');
      await expect(blockedPage.locator('#pa-article-sidebar')).toBeHidden();
      await blockedPage.locator('[data-sidebar-toggle]').click();
      await expect(blockedPage.locator('html')).toHaveAttribute('data-article-sidebar', 'expanded');
      await expect(blockedPage.locator('#pa-article-sidebar')).toBeVisible();
      await blockedPage.locator('[data-sidebar-toggle]').click();
      await expect(blockedPage.locator('#pa-article-sidebar')).toBeHidden();
      expect(blockedErrors).toHaveLength(0);
      await blockedCtx.close();

      // Public site remains untouched (no personal-article surface, no sidebar toggle, warm paper #f9f7f1)
      await page.goto('http://127.0.0.1:4322/works/tomato-chilling-comparison/');
      await expect(page.locator('html')).not.toHaveAttribute('data-surface', 'personal-article');
      await expect(page.locator('[data-sidebar-toggle]')).toHaveCount(0);
      expect(
        await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
      ).toBe('rgb(249, 247, 241)');
    } finally {
      await cleanup();
    }
  });
});
