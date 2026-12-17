import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openLibrary, openStudy } from '../src/storage/database';
import { importFolder } from '../src/storage/import';
import { hash } from '../scripts/sources/service';

const port = '14328';
const baseURL = 'http://127.0.0.1:' + port;
test.use({ baseURL });

test('私人文章页左栏目录与信息、右栏宽正文对齐、1440/1024双栏、窄屏折叠目录、偏好与无障碍全通过', async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(90000);
  const temp = mkdtempSync(join(tmpdir(), 'optimal-article-layout-'));
  const root = join(temp, 'data');
  const db = openLibrary(root, true);
  openStudy(root, true).close();
  await importFolder(db, root, process.cwd(), true);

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
    `---
slug: feedback-sample
version: "1.0"
status: ready
title: "周三的排练室还需要预约吗？"
deck: "合唱团的排练时间改了。负责人翻出签到记录，想弄清还有多少人能在周三晚上赶来。"
kind: essay
processingMode: original
topic: "认知偏差与决策"
publishedAt: "2026-12-17"
readingMinutes: 3
sourceDigest: "${digest}"
authors:
  - name: "高品质生活 · AI 撰稿"
sources:
  - title: "Faulty Decision Making"
    publisher: "Synthetic Academy"
    url: "${sampleUrl}"
    language: "英文"
    accessNote: "公开网页"
    verifiedAt: "2026-12-17"
relatedWorks: []
aliases: []
questions:
  - "签到记录能说明大家更喜欢哪个时间段吗？"
revisionLog:
  - version: "1.0"
    date: "2026-12-17"
    summary: "测试样稿"
---

第一段正文用于验证首段位置与左对齐宽排效果，确认在 1440 桌面视口下无需滚动即可顺畅进入阅读。

## 排练室的签到记录

第二段正文展开具体观察，配合左侧常驻目录进行章节定位与高亮验证。
`,
  );
  await importFolder(db, root, synthDir);
  db.close();

  const server: ChildProcess = spawn(process.execPath, ['scripts/start-private.mjs'], {
    env: { ...process.env, OPTIMAL_LIFE_HOME: root, PORT: port },
    stdio: 'inherit',
  });

  try {
    await expect
      .poll(async () => (await request.get('/').catch(() => null))?.status())
      .toBe(200);

    // 1. 1440×900 text-only essay: swapped A layout geometry, y < 390, prose width 850–920px, left alignment.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/works/morning-route-two-streets/?issue=1');

    await expect(page.locator('html')).toHaveAttribute('data-surface', 'personal-article');
    await expect(page.locator('html')).toHaveAttribute('data-measure', 'auto');

    // Compact top bar checks
    const nav = page.locator('.pa-nav');
    for (const label of ['今日', '往期', '检索', '书房', '选题书架']) {
      await expect(nav.getByRole('link', { name: label })).toBeVisible();
    }
    const prefsSummary = page.locator('details.pa-prefs > summary');
    await expect(prefsSummary).toHaveAccessibleName('阅读设置');
    await expect(prefsSummary.locator('.pa-tool-text')).toHaveText('设置');
    await expect(prefsSummary.locator('svg.pa-tool-aa')).toHaveAttribute('aria-hidden', 'true');

    const metrics1440 = await page.evaluate(() => {
      const layout = document.querySelector('.pa-layout')!.getBoundingClientRect();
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
      };
    });

    expect(metrics1440.sidebarRight).toBeLessThan(metrics1440.articleX);
    expect(metrics1440.sidebarWidth / metrics1440.layoutWidth).toBeGreaterThanOrEqual(0.2);
    expect(metrics1440.sidebarWidth / metrics1440.layoutWidth).toBeLessThanOrEqual(0.3);
    expect(Math.abs(metrics1440.titleX - metrics1440.deckX)).toBeLessThanOrEqual(2);
    expect(Math.abs(metrics1440.titleX - metrics1440.firstPX)).toBeLessThanOrEqual(2);
    expect(metrics1440.textAlign).toBe('left');
    expect(metrics1440.firstPY).toBeLessThan(390);
    expect(metrics1440.firstPWidth).toBeGreaterThanOrEqual(850);
    expect(metrics1440.firstPWidth).toBeLessThanOrEqual(920);
    expect(metrics1440.scrollWidth).toBeLessThanOrEqual(metrics1440.innerWidth + 1);
    expect(metrics1440.bgLight).toBe('rgb(255, 255, 255)');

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
    expect(m32.pRect.width).toBeLessThan(metrics1440.firstPWidth - 150);

    await prefsDetails.locator('[data-pref-key="measure"][data-pref-value="36"]').click();
    const m36Width = await page.evaluate(
      () => document.querySelector('.prose > p')!.getBoundingClientRect().width,
    );
    expect(m36Width).toBeGreaterThan(m32.pRect.width);
    expect(m36Width).toBeLessThan(metrics1440.firstPWidth - 50);

    await prefsDetails.locator('[data-pref-key="measure"][data-pref-value="auto"]').click();
    const mAutoWidth = await page.evaluate(
      () => document.querySelector('.prose > p')!.getBoundingClientRect().width,
    );
    expect(mAutoWidth).toBeGreaterThanOrEqual(850);

    // Night mode switch + reload pre-paint check
    await prefsDetails.locator('[data-pref-key="theme"][data-pref-value="dark"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
    ).toBe('rgb(21, 33, 38)');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
    ).toBe('rgb(21, 33, 38)');

    // Axe accessibility check in dark mode on text-only essay (including WCAG 2.1 A/AA)
    const darkEssayAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(darkEssayAxe.violations).toEqual([]);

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
      const axeLight = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        axeLight.violations,
        `Axe light violations on ${route}: ${JSON.stringify(axeLight.violations.map((v) => v.id))}`,
      ).toEqual([]);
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
    await fb.getByRole('button', { name: '很有收获' }).click();
    await expect(fb.getByRole('button', { name: '很有收获' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const feedbackAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(feedbackAxe.violations).toEqual([]);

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

    expect(metrics1920.layoutWidth).toBeGreaterThanOrEqual(1580);
    expect(metrics1920.layoutWidth).toBeLessThanOrEqual(1660);
    expect(metrics1920.firstPWidth).toBeGreaterThanOrEqual(1080);
    expect(metrics1920.firstPWidth).toBeLessThanOrEqual(1130);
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
    expect(metrics1920.titleFontSize).toBeGreaterThan(metrics1440.titleFontSize);
    expect(metrics1920.firstPY).toBeLessThan(390);
    expect(metrics1920.scrollWidth).toBeLessThanOrEqual(metrics1920.innerWidth + 1);

    const wideAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      wideAxe.violations,
      `Axe 1920 violations: ${JSON.stringify(wideAxe.violations.map((v) => v.id))}`,
    ).toEqual([]);

    const prefs1920 = page.locator('details.pa-prefs');
    await prefs1920.locator('summary').click();
    await prefs1920.locator('[data-pref-key="measure"][data-pref-value="32"]').click();
    const w32 = await page.evaluate(() => ({
      titleX: document.querySelector('.pa-title')!.getBoundingClientRect().x,
      pRect: document.querySelector('.prose > p')!.getBoundingClientRect().toJSON(),
    }));
    expect(Math.abs(w32.titleX - w32.pRect.x)).toBeLessThanOrEqual(2);
    expect(w32.pRect.width).toBeLessThan(metrics1920.firstPWidth - 300);

    await prefs1920.locator('[data-pref-key="measure"][data-pref-value="36"]').click();
    const w36Width = await page.evaluate(
      () => document.querySelector('.prose > p')!.getBoundingClientRect().width,
    );
    expect(w36Width).toBeGreaterThan(w32.pRect.width);
    expect(w36Width).toBeLessThan(metrics1920.firstPWidth - 200);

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

      const narrowAxe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        narrowAxe.violations,
        `Axe narrow (${vp.width}) violations: ${JSON.stringify(narrowAxe.violations.map((v) => v.id))}`,
      ).toEqual([]);
    }

    // 7. No-JS readability: prose, sidebar TOC, native details (cite, prefs, share, mobile TOC) all work without JS
    const noJsContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 1440, height: 900 },
    });
    const noJsPage = await noJsContext.newPage();
    await noJsPage.goto('/works/tomato-chilling-comparison/?issue=1');
    await expect(noJsPage.locator('.prose')).toContainText('周一傍晚在菜市场');
    await noJsPage.locator('.pa-side-toc a[href="#sources"]').click();
    await expect(noJsPage.locator('#sources')).toBeVisible();
    await noJsPage.locator('details.pa-prefs > summary').click();
    await expect(noJsPage.locator('details.pa-prefs')).toHaveAttribute('open', '');
    await noJsPage.locator('#sidebar-cite > summary').click();
    await expect(noJsPage.locator('#sidebar-cite')).toHaveAttribute('open', '');
    await noJsContext.close();
  } finally {
    if (server.exitCode === null && server.kill()) await once(server, 'exit');
    rmSync(temp, { recursive: true, force: true });
  }
});
