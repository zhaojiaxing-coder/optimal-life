import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openLibrary, openStudy } from '../src/storage/database';
import { importFolder } from '../src/storage/import';
import { issue } from '../src/storage/read';

const port = '14329';
const baseURL = 'http://127.0.0.1:' + port;
test.use({ baseURL });

test('私人首页与单期共用白底松绿紧凑横栏、无图主文左对齐横铺、左目录键盘折叠、导语独立字体及去标签回归', async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(90000);
  const temp = mkdtempSync(join(tmpdir(), 'optimal-home-layout-'));
  const root = join(temp, 'data');
  const db = openLibrary(root, true);
  const studyDb = openStudy(root, true);
  await importFolder(db, root, process.cwd(), true);
  studyDb.close();
  db.close();

  const startServer = async () => {
    const proc = spawn(process.execPath, ['scripts/start-private.mjs'], {
      env: { ...process.env, OPTIMAL_LIFE_HOME: root, PORT: port },
      stdio: 'inherit',
    });
    await expect
      .poll(async () => (await request.get('/').catch(() => null))?.status())
      .toBe(200);
    return proc;
  };
  const stopServer = async (proc: ChildProcess) => {
    if (proc.exitCode === null && proc.kill()) await once(proc, 'exit');
  };

  let server = await startServer();

  try {
    // 1. Private home (/) multi-work issue shares compact bar, white/pine-green palette, nav, and distinct deck font
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(page.locator('html')).toHaveAttribute('data-surface', 'personal-article');
    await expect(page.locator('[data-sidebar-toggle]')).toHaveCount(0);
    await expect(page.locator('.pa-brand-mark')).toBeVisible();
    const nav = page.locator('.pa-nav');
    for (const label of ['今日', '往期', '检索', '书房', '选题书架']) {
      await expect(nav.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    await expect(nav.getByRole('link', { name: '今日', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.locator('details.pa-prefs > summary')).toHaveAccessibleName('阅读设置');

    const homeMetrics = await page.evaluate(() => {
      const htmlStyle = getComputedStyle(document.documentElement);
      const barEl = document.querySelector('.pa-bar')!;
      const bar = document.querySelector('.pa-bar-inner')!.getBoundingClientRect();
      const layout = document.querySelector('.pa-layout')!.getBoundingClientRect();
      const sidebar = document.querySelector('.pa-sidebar')!.getBoundingClientRect();
      const main = document.querySelector('.pa-issue-main')!.getBoundingClientRect();
      const titleEl = document.querySelector('#lead-article-title')!;
      const deckEl = document.querySelector('.lead-deck')!;
      const cardDeckEl = document.querySelector('.card-deck')!;
      const ctaEl = document.querySelector('.lead-cta')!;
      return {
        bg: htmlStyle.backgroundColor,
        bodyBg: getComputedStyle(document.body).backgroundColor,
        barBg: getComputedStyle(barEl).backgroundColor,
        titleFont: getComputedStyle(titleEl).fontFamily,
        deckFont: getComputedStyle(deckEl).fontFamily,
        deckWeight: Number(getComputedStyle(deckEl).fontWeight),
        cardDeckFont: getComputedStyle(cardDeckEl).fontFamily,
        ctaBg: getComputedStyle(ctaEl).backgroundColor,
        barX: bar.x,
        layoutX: layout.x,
        sidebarRight: sidebar.right,
        mainX: main.x,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });

    expect(homeMetrics.bg).toBe('rgb(249, 247, 241)');
    expect(homeMetrics.bodyBg).toBe('rgb(249, 247, 241)');
    expect(homeMetrics.barBg).toBe('rgb(249, 247, 241)');
    expect(homeMetrics.ctaBg).toBe('rgb(8, 118, 107)');
    expect(homeMetrics.sidebarRight).toBeLessThan(homeMetrics.mainX);
    expect(Math.abs(homeMetrics.barX - homeMetrics.layoutX)).toBeLessThanOrEqual(2);
    expect(homeMetrics.deckFont).not.toBe(homeMetrics.titleFont);
    expect(homeMetrics.cardDeckFont).toBe(homeMetrics.deckFont);
    expect(homeMetrics.deckWeight).toBeLessThanOrEqual(450);
    expect(homeMetrics.scrollWidth).toBeLessThanOrEqual(homeMetrics.innerWidth + 1);

    // Low-value tags stripped on private home; secondary count vs sidebar total count
    const homeText = await page.locator('#main-content').innerText();
    expect(homeText).not.toMatch(/\b原作\b|\bv1\.0\b|项原始出处/);
    await expect(page.locator('.masthead-issue-code')).toHaveText('第 01 期');
    await expect(page.locator('#issue-contents .section-subnote')).toHaveText('共收 3 篇');
    await expect(page.locator('.pa-issue-summary-meta')).toHaveText('本期共 4 篇');

    // Light Axe check on multi-work home
    const homeAxeLight = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(homeAxeLight.violations).toEqual([]);

    // Day/Night toggle on home persists across reload and navigation to /issues/1/ and /works/*
    await page.locator('details.pa-prefs > summary').click();
    await page
      .locator('details.pa-prefs [data-pref-key="theme"][data-pref-value="dark"]')
      .click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
    ).toBe('rgb(21, 33, 38)');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
    ).toBe('rgb(21, 33, 38)');

    const homeAxeDark = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(homeAxeDark.violations).toEqual([]);

    // Navigate to single issue page (/issues/1/) -> dark mode persists, archive backlink present, active nav '往期'
    await page.goto('/issues/1/');
    await expect(page.locator('html')).toHaveAttribute('data-surface', 'personal-article');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('.pa-nav a[aria-current="page"]')).toHaveText('往期');
    await expect(page.locator('.masthead-issue-code')).toHaveText('第 01 期');
    await expect(page.locator('.pa-crumb-archive')).toHaveAttribute('href', '/issues/');
    await expect(page.locator('#issue-contents .section-subnote')).toHaveText('共收 3 篇');
    await expect(page.locator('.pa-issue-summary-meta')).toHaveText('本期共 4 篇');

    // Switch back to light mode
    await page.locator('details.pa-prefs > summary').click();
    await page
      .locator('details.pa-prefs [data-pref-key="theme"][data-pref-value="light"]')
      .click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
    ).toBe('rgb(249, 247, 241)');
    await expect(page.locator('[data-sidebar-toggle]')).toHaveCount(0);

    // Article sidebar collapse preference must not affect private home (/) or single issue (/issues/1/)
    await page.evaluate(() => window.localStorage.setItem('ol:articleSidebar', 'collapsed'));
    await page.reload();
    await expect(page.locator('html')).not.toHaveAttribute('data-article-sidebar', 'collapsed');
    await expect(page.locator('.pa-sidebar')).toBeVisible();
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveAttribute('data-article-sidebar', 'collapsed');
    await expect(page.locator('.pa-sidebar')).toBeVisible();
    await page.evaluate(() => window.localStorage.removeItem('ol:articleSidebar'));

    // 2. Article page: collapsible desktop left TOC (default open, keyboard Enter/Space), distinct deck font vs sans & serif prose, stripped crumb tags, preserved audit UI
    await page.goto('/works/morning-route-two-streets/?issue=1');
    const crumbText = await page.locator('.pa-crumb').innerText();
    expect(crumbText).toContain('第 01 期');
    expect(crumbText).toContain('日常与居住');
    expect(crumbText).not.toMatch(/散文|原作|v1\.0/);

    // Distinct deck font vs BOTH sans and serif prose, while left-aligned
    const checkFontsAndAlignment = async () =>
      page.evaluate(() => {
        const title = document.querySelector('.pa-title')!;
        const deck = document.querySelector('.pa-deck')!;
        const prose = document.querySelector('.prose')!;
        const firstP = document.querySelector('.prose > p')!;
        return {
          titleX: title.getBoundingClientRect().x,
          deckX: deck.getBoundingClientRect().x,
          firstPX: firstP.getBoundingClientRect().x,
          deckFont: getComputedStyle(deck).fontFamily,
          deckWeight: Number(getComputedStyle(deck).fontWeight),
          proseFont: getComputedStyle(prose).fontFamily,
        };
      });

    const sansFonts = await checkFontsAndAlignment();
    expect(sansFonts.deckFont).not.toBe(sansFonts.proseFont);
    expect(sansFonts.deckWeight).toBeLessThanOrEqual(450);
    expect(Math.abs(sansFonts.titleX - sansFonts.deckX)).toBeLessThanOrEqual(2);
    expect(Math.abs(sansFonts.titleX - sansFonts.firstPX)).toBeLessThanOrEqual(2);

    await page.locator('details.pa-prefs > summary').click();
    await page
      .locator('details.pa-prefs [data-pref-key="fontFamily"][data-pref-value="serif"]')
      .click();
    const serifFonts = await checkFontsAndAlignment();
    expect(serifFonts.proseFont).not.toBe(sansFonts.proseFont);
    expect(serifFonts.deckFont).toBe(sansFonts.deckFont);
    expect(serifFonts.deckFont).not.toBe(serifFonts.proseFont);
    expect(Math.abs(serifFonts.titleX - serifFonts.deckX)).toBeLessThanOrEqual(2);

    // Reset font family to sans and close popover
    await page
      .locator('details.pa-prefs [data-pref-key="fontFamily"][data-pref-value="sans"]')
      .click();
    await page.keyboard.press('Escape');

    // Desktop TOC collapsible behavior: default open, keyboard Enter/Space toggles, focus kept, active link preserved
    const desktopToc = page.locator('.pa-toc-details');
    const desktopTocSummary = desktopToc.locator('> summary');
    await expect(desktopToc).toHaveAttribute('open', '');
    await expect(desktopToc.locator('[data-toc-link]').first()).toBeVisible();

    await desktopTocSummary.focus();
    await page.keyboard.press('Enter');
    await expect(desktopToc).not.toHaveAttribute('open', '');
    await expect(desktopToc.locator('[data-toc-link]').first()).toBeHidden();
    await expect(desktopTocSummary).toBeFocused();

    await page.keyboard.press('Space');
    await expect(desktopToc).toHaveAttribute('open', '');
    await expect(desktopToc.locator('[data-toc-link]').first()).toBeVisible();
    await expect(desktopTocSummary).toBeFocused();

    // Share audit trigger remains available
    await expect(page.locator('.pa-share-trigger')).toBeVisible();

    // No-JS desktop TOC collapse/expand works without scripts
    const noJsContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 1440, height: 900 },
    });
    const noJsPage = await noJsContext.newPage();
    await noJsPage.goto('/works/morning-route-two-streets/?issue=1');
    const noJsToc = noJsPage.locator('.pa-toc-details');
    await expect(noJsToc).toHaveAttribute('open', '');
    await noJsToc.locator('> summary').click();
    await expect(noJsToc).not.toHaveAttribute('open', '');
    await noJsToc.locator('> summary').click();
    await expect(noJsToc).toHaveAttribute('open', '');
    await noJsContext.close();

    // 3. Seed a single-work NO-COVER daily issue (with editorialNote == deck) + historical v1.0 & resume progress
    await stopServer(server);
    const db2 = openLibrary(root);
    const study2 = openStudy(root);
    const baseIssue = issue(db2)!.issue;
    baseIssue.issueNumber = 2;
    baseIssue.issueCode = '第 02 期';
    baseIssue.plannedDate = baseIssue.issuedAt = '2026-12-17';
    baseIssue.themeTitle = '步行与街区尺度的日常';
    const deckLine = '在两条平行的回家路上，决定松弛感的往往不是风景，而是路口停留的节奏。';
    baseIssue.editorialNote = deckLine;
    baseIssue.leadWork = {
      slug: 'morning-route-two-streets',
      version: '2.0',
      sectionLabel: '本期主文',
    };
    delete baseIssue.knowledgeWork;
    delete baseIssue.discoveryWork;
    delete baseIssue.artWork;

    const synthDir = join(temp, 'issue2');
    mkdirSync(join(synthDir, 'works'), { recursive: true });
    mkdirSync(join(synthDir, 'issues'), { recursive: true });
    const essayMd = readFileSync('src/content/works/morning-route-two-streets.md', 'utf8')
      .replace('version: "1.0"', 'version: "2.0"')
      .replace(/^deck: .+$/m, `deck: "${deckLine}"`)
      .replace(/relatedWorks:[\s\S]*?(?=^[a-zA-Z])/m, 'relatedWorks: []\n');
    writeFileSync(join(synthDir, 'works/morning-v2.md'), essayMd);
    writeFileSync(join(synthDir, 'issues/2.json'), JSON.stringify(baseIssue));
    await importFolder(db2, root, synthDir);

    study2
      .prepare('INSERT INTO progress(slug,version,anchor,updated) VALUES(?,?,?,?)')
      .run('tomato-chilling-comparison', '1.0', 'sources', 1);
    study2.close();
    db2.close();

    server = await startServer();

    // Verify no-cover single-work home layout on 1440×900, 1024×768, 768×1024, 390×844, 320×720
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 320, height: 720 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto('/');

      const textOnlyMetrics = await page.evaluate(() => {
        const crumb = document.querySelector('.pa-crumb')!.getBoundingClientRect();
        const lead = document.querySelector('.pa-lead-spread--text-only')!.getBoundingClientRect();
        const title = document.querySelector('#lead-article-title')!.getBoundingClientRect();
        const sidebar = document.querySelector('.pa-sidebar')!.getBoundingClientRect();
        const main = document.querySelector('.pa-issue-main')!.getBoundingClientRect();
        return {
          crumbX: crumb.x,
          leadX: lead.x,
          leadWidth: lead.width,
          titleX: title.x,
          sidebarRight: sidebar.right,
          mainX: main.x,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          bodyText: document.body.innerText,
        };
      });

      expect(textOnlyMetrics.scrollWidth).toBeLessThanOrEqual(textOnlyMetrics.innerWidth + 1);
      expect(Math.abs(textOnlyMetrics.crumbX - textOnlyMetrics.titleX)).toBeLessThanOrEqual(2);
      if (vp.width >= 900) {
        expect(textOnlyMetrics.sidebarRight).toBeLessThan(textOnlyMetrics.mainX);
      }
      if (vp.width >= 1440) {
        expect(textOnlyMetrics.leadWidth).toBeGreaterThanOrEqual(780);
      }
      // Resume line is in sidebar and editorialNote == deckLine is not duplicated
      await expect(page.locator('.pa-sidebar .resume-line a')).toBeVisible();
      expect(textOnlyMetrics.bodyText.split(deckLine).length - 1).toBe(1);
      expect(textOnlyMetrics.bodyText).not.toMatch(/\b散文\b|\b原作\b|\bv2\.0\b|本期独篇/);

      const vpAxe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        vpAxe.violations,
        `Axe violations at ${vp.width}×${vp.height}: ${JSON.stringify(vpAxe.violations.map((v) => v.id))}`,
      ).toEqual([]);
    }

    // Historical version audit banner preserved when visiting v1.0 of morning-route-two-streets
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/works/morning-route-two-streets/?v=1.0');
    const v1Banner = page.locator('.pa-version-banner');
    await expect(v1Banner).toContainText('发刊原文');
    await expect(v1Banner).toContainText('正在阅读历史版 v1.0');
    await expect(v1Banner).toContainText('查看当前版 v2.0');
    await expect(v1Banner.locator('.pa-version-details')).not.toHaveAttribute('open', '');
    await expect(v1Banner.locator('.pa-version-banner-meta')).toBeHidden();
    expect(await v1Banner.innerText()).not.toMatch(/v1\.0|v2\.0/);
    await v1Banner.locator('.pa-version-details > summary').click();
    await expect(v1Banner.locator('.pa-version-details')).toHaveAttribute('open', '');
    await expect(v1Banner.locator('.pa-version-banner-meta')).toBeVisible();
  } finally {
    await stopServer(server);
    rmSync(temp, { recursive: true, force: true });
  }
});
