import { expect, test } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { localDay } from '@server/library/work-queries';
import { importFolder } from '@server/storage/import';
import { assertNoAxeViolations, buildWorkMarkdown, createPrivateEnv } from './helpers/private-env';
import { seedFutureRevision, seedRevisionIssue2 } from './helpers/private-fixtures';

const port = '14330';
const baseURL = 'http://127.0.0.1:' + port;
test.use({ baseURL });

test('私人首页修订版展示与归档隔离、旧链接、旧进度及文章页导航', async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(90000);
  const { temp, root, db, start, stop, cleanup } = await createPrivateEnv({
    prefix: 'optimal-revision-',
    port,
    request,
  });

  const today = localDay();
  const { leadSlug, sideSlugA, sideSlugB, oldTitle, oldDeck, oldNote, oldAuthor, v1Anchor } =
    await seedRevisionIssue2(temp, root, db, today);

  try {
    await seedFutureRevision(temp, root, db, leadSlug);
    // Verify future-dated revision (2099-01-01) does NOT appear on / or trigger ?issue=2 banner over HTTP
    await start();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('#lead-article-title')).toHaveText(oldTitle);
    await expect(page.locator('.pa-revised-badge')).toHaveCount(0);
    await page.goto(`/works/${leadSlug}/?issue=2`);
    await expect(page.locator('.pa-version-banner')).toHaveCount(0);
    await stop();

    // Now import v2.0 of leadSlug WITHOUT dailyIntro and WITHOUT cover (text-only revision)
    const rev2Dir = join(temp, 'rev2');
    mkdirSync(join(rev2Dir, 'works'), { recursive: true });
    const v2Title = '街角座椅的真实观察（修订版一）';
    const v2Deck = '核实原始记录后重写的导语：人们挪动椅子只差十厘米。';
    const v2Author = '修订作者乙';
    writeFileSync(
      join(rev2Dir, 'works/lead-v2.md'),
      buildWorkMarkdown({
        slug: leadSlug,
        version: '2.0',
        title: v2Title,
        deck: v2Deck,
        author: v2Author,
        topic: '公共空间',
        publishedAt: today,
        readingMinutes: 8,
        body: `核对一手田野笔记后重写的第一段正文，纠正文风与细节，并补充必要的观察语境与具体比较对象。\n\n## 修订后的第二章\n\n展开连续三周的实地观测结果与适用条件，说明为何此前导语判断失真。`,
      }),
    );
    await importFolder(db, root, rev2Dir);

    await start();

    // 1. Homepage (/) with v2.0 (no dailyIntro, no cover):
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(page.locator('#lead-article-title')).toHaveText(v2Title);
    await expect(page.locator('.lead-deck')).toHaveText(v2Deck);
    await expect(page.locator('#lead-article .meta-line')).toContainText(v2Author);
    await expect(page.locator('#lead-article .meta-line')).toContainText('约 8 分钟');
    await expect(page.locator('#lead-article .lead-figure')).toHaveCount(0);
    await expect(page.locator('#lead-article.pa-lead-spread--text-only')).toBeVisible();
    await expect(page.locator('#lead-article .pa-revised-badge')).toHaveText('修订版');
    await expect(page.locator('.lead-cta')).toHaveAttribute('href', `/works/${leadSlug}/`);
    await expect(page.locator('.pa-issued-origin-link')).toHaveAttribute(
      'href',
      `/works/${leadSlug}/?issue=2`,
    );

    // Old editorialNote is NOT shown; sidebar TOC synced; unrelated draft absent
    const homeBodyText = await page.locator('body').innerText();
    expect(homeBodyText).not.toContain(oldNote);
    expect(homeBodyText).not.toContain(oldDeck);
    expect(homeBodyText).not.toContain('无关储备稿件标题');
    await expect(page.locator('.pa-issue-note')).toHaveCount(0);
    await expect(page.locator('.pa-issue-toc')).toContainText(v2Title);
    await expect(page.locator('.pa-crumb')).not.toContainText('v2.0');
    await expect(page.locator('.pa-crumb')).not.toContainText('v1.0');
    await expect(page.locator('#issue-contents .section-subnote')).toHaveText('共收 2 篇');
    await expect(page.locator('.pa-issue-summary-meta')).toHaveText('本期共 3 篇');

    // Old Continue Reading on / remains frozen to v1.0 + v1Anchor
    await expect(page.locator('.resume-line a')).toHaveAttribute(
      'href',
      `/works/${leadSlug}/?v=1.0#${v1Anchor}`,
    );
    await expect(page.locator('.resume-line a')).toContainText(oldTitle);

    // 2. Import v3.0 WITH dailyIntro AND new cover -> verify homepage updates cover + sidebar dailyIntro
    await stop();
    const rev3Dir = join(temp, 'rev3');
    mkdirSync(join(rev3Dir, 'works'), { recursive: true });
    mkdirSync(join(rev3Dir, 'images'), { recursive: true });
    writeFileSync(
      join(rev3Dir, 'images/v3-cover.jpg'),
      readFileSync('apps/magazine/sites/demo/public/images/paris-deux-chaises.jpg'),
    );
    const v3Title = '街角座椅的真实观察（终定修订）';
    const v3Deck = '终定修订导语：补充春季四次复核后的结论。';
    const v3Intro = '修订卷首语：本期主文已补充实地照片与原始记录。';
    const v3Author = '修订作者丙';
    writeFileSync(
      join(rev3Dir, 'works/lead-v3.md'),
      buildWorkMarkdown({
        slug: leadSlug,
        version: '3.0',
        title: v3Title,
        deck: v3Deck,
        author: v3Author,
        topic: '公共空间改造',
        publishedAt: today,
        readingMinutes: 8,
        dailyIntro: v3Intro,
        cover: {
          src: '/images/v3-cover.jpg',
          width: 1024,
          height: 733,
          alt: '修订版春日长椅封面',
        },
        body: `终定修订版第一段正文，包含完整依据与比较条件，适合读者独立阅读并据此核对相关观察记录。\n\n## 复核记录\n\n详细列出四次复核的条件与误差范围，保留完整来源与边界说明供进一步查证。`,
      }),
    );
    await importFolder(db, root, rev3Dir);
    await start();

    await page.goto('/');
    await expect(page.locator('#lead-article-title')).toHaveText(v3Title);
    await expect(page.locator('.lead-deck')).toHaveText(v3Deck);
    await expect(page.locator('#lead-article .meta-line')).toContainText(v3Author);
    await expect(page.locator('#lead-article .meta-line')).toContainText('约 8 分钟');
    await expect(page.locator('#lead-article .lead-figure img')).toHaveAttribute(
      'alt',
      '修订版春日长椅封面',
    );
    await expect(page.locator('.pa-issue-note')).toHaveText(v3Intro);
    await expect(page.locator('.pa-issue-theme')).toHaveText('公共空间改造');
    await expect(page.locator('.pa-issue-toc')).toContainText(v3Title);

    await assertNoAxeViolations(page, 'revision home');

    // 3. Enter revised article from homepage -> /works/<slug>/
    await page.locator('.lead-cta').click();
    await expect(page).toHaveURL(`/works/${leadSlug}/`);
    await expect(page.locator('.pa-title')).toHaveText(v3Title);
    await expect(page.locator('.pa-crumb')).toContainText('第 02 期');
    await expect(page.locator('.pa-crumb')).toContainText('公共空间改造');
    await expect(page.locator('.pa-crumb')).not.toContainText('v3.0');
    await expect(page.locator('.pa-crumb')).not.toContainText('v1.0');
    // Does not pretend to be issued version: shows 入库日期 and honest link to 发刊原文
    await expect(page.locator('.article-byline')).toContainText('入库日期');
    await expect(page.locator('.article-byline')).not.toContainText('发刊日期');
    await expect(page.locator('.pa-fact-revision a')).toHaveAttribute(
      'href',
      `/works/${leadSlug}/?issue=2`,
    );

    // Still has "本期其他文章" sidebar navigation + bottom pager to Issue 2's other works
    const peerLinks = page.locator('.pa-related-card');
    await expect(peerLinks).toHaveCount(2);
    await expect(peerLinks.nth(0)).toHaveAttribute('href', `/works/${sideSlugA}/?issue=2`);
    await expect(peerLinks.nth(1)).toHaveAttribute('href', `/works/${sideSlugB}/?issue=2`);
    await expect(page.locator('.issue-pager a[rel="next"]')).toHaveAttribute(
      'href',
      `/works/${sideSlugA}/?issue=2`,
    );

    await assertNoAxeViolations(page, 'revision article');

    // Navigate to secondary work via sidebar, then click lead in sidebar (?issue=2)
    await page.locator('[data-sidebar-toggle]').click();
    await peerLinks.nth(0).click();
    await expect(page).toHaveURL(`/works/${sideSlugA}/?issue=2`);
    await page.locator(`.pa-related-card[href="/works/${leadSlug}/?issue=2"]`).click();
    await expect(page).toHaveURL(`/works/${leadSlug}/?issue=2`);

    // 4. Historical ?issue=2 page: frozen v1.0, concise prompt + single CTA by default, expandable version details
    await expect(page.locator('.pa-title')).toHaveText(oldTitle);
    await expect(page.locator('.pa-crumb')).toContainText('第 02 期');
    await expect(page.locator('.pa-crumb')).not.toContainText('v1.0');
    await expect(page.locator('.article-byline')).toContainText('发刊日期');
    const banner = page.locator('.pa-version-banner');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('发刊原文');
    await expect(banner).toContainText('正在阅读历史版 v1.0');
    await expect(banner).toContainText('查看当前版 v3.0');
    const details = banner.locator('.pa-version-details');
    await expect(details).not.toHaveAttribute('open', '');
    await expect(banner.locator('.pa-version-banner-meta')).toBeHidden();
    expect(await banner.innerText()).not.toMatch(/v1\.0|v3\.0/);
    await expect(banner.locator('a:visible')).toHaveCount(1);
    const bannerCta = banner.getByRole('link', { name: /阅读修订版/ });
    await expect(bannerCta).toHaveAttribute('href', `/works/${leadSlug}/`);
    const bannerBox = await banner.boundingBox();
    expect(bannerBox).not.toBeNull();
    expect(bannerBox!.y).toBeLessThan(350);

    // Clicking 版本详情 reveals technical version numbers and current version link
    await details.locator('> summary').click();
    await expect(details).toHaveAttribute('open', '');
    await expect(banner.locator('.pa-version-banner-meta')).toBeVisible();
    await expect(banner.locator('.pa-version-banner-meta')).toContainText('正在阅读历史版 v1.0');
    await expect(banner.locator('.pa-version-banner-meta')).toContainText('查看当前版 v3.0');
    await expect(banner.locator('a:visible')).toHaveCount(2);
    await details.locator('> summary').click();
    await expect(details).not.toHaveAttribute('open', '');
    await expect(banner.locator('.pa-version-banner-meta')).toBeHidden();

    await assertNoAxeViolations(page, 'revision old issue');

    // Dark-mode Axe check on historical banner (including expanded details)
    await page.locator('details.pa-prefs > summary').click();
    await page.locator('details.pa-prefs [data-pref-key="theme"][data-pref-value="dark"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await details.locator('> summary').click();
    await expect(details).toHaveAttribute('open', '');
    await assertNoAxeViolations(page, 'revision dark banner');
    await page.locator('details.pa-prefs > summary').click();
    await page.locator('details.pa-prefs [data-pref-key="theme"][data-pref-value="light"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.keyboard.press('Escape');

    // Unpinned historical draft (?v=2.0) shows 历史稿 prompt and hides version numbers until expanded
    await page.goto(`/works/${leadSlug}/?v=2.0`);
    const draftBanner = page.locator('.pa-version-banner');
    await expect(draftBanner).toContainText('历史稿');
    await expect(draftBanner.locator('.pa-version-banner-meta')).toBeHidden();
    expect(await draftBanner.innerText()).not.toMatch(/v2\.0|v3\.0/);
    await draftBanner.locator('.pa-version-details > summary').click();
    await expect(draftBanner.locator('.pa-version-banner-meta')).toBeVisible();
    await expect(draftBanner.locator('.pa-version-banner-meta')).toContainText('正在阅读历史版 v2.0');
    await expect(draftBanner.locator('.pa-version-banner-meta')).toContainText('查看当前版 v3.0');
    await page.goto(`/works/${leadSlug}/?issue=2`);

    // Clicking "阅读修订版" goes to current v3.0
    await bannerCta.click();
    await expect(page).toHaveURL(`/works/${leadSlug}/`);
    await expect(page.locator('.pa-title')).toHaveText(v3Title);

    // 5. Archive page (/issues/2/): strictly frozen to v1.0, no "修订版", old editorialNote preserved
    await page.goto('/issues/2/');
    await expect(page.locator('#lead-article-title')).toHaveText(oldTitle);
    await expect(page.locator('.lead-deck')).toHaveText(oldDeck);
    await expect(page.locator('#lead-article .meta-line')).toContainText(oldAuthor);
    await expect(page.locator('#lead-article .meta-line')).toContainText('约 2 分钟');
    await expect(page.locator('#lead-article .lead-figure img')).toHaveAttribute(
      'alt',
      '初版横幅封面',
    );
    await expect(page.locator('.pa-issue-note')).toHaveText(oldNote);
    await expect(page.locator('.pa-revised-badge')).toHaveCount(0);
    await expect(page.locator('#issue-contents .section-subnote')).toHaveText('共收 2 篇');
    await expect(page.locator('.pa-issue-summary-meta')).toHaveText('本期共 3 篇');
    await expect(page.locator('.lead-cta')).toHaveAttribute('href', `/works/${leadSlug}/?issue=2`);

    // Archive fallback in Issue 1 remains untouched
    await page.goto('/issues/1/');
    await expect(page.locator('#lead-article-title')).toContainText('番茄');

    // 6. Study page (/study/) & old ?v=1.0 progress link remain frozen
    await page.goto('/study/');
    const studyLink = page.locator('article a').first();
    await expect(studyLink).toHaveAttribute('href', `/works/${leadSlug}/?v=1.0#${v1Anchor}`);
    await studyLink.click();
    await expect(page).toHaveURL(new RegExp(`/works/${leadSlug}/\\?v=1\\.0#${v1Anchor}$`));
    await expect(page.locator('.pa-title')).toHaveText(oldTitle);
    await expect(page.locator('.pa-version-banner')).toContainText('正在阅读历史版 v1.0');
    await expect(page.locator('.pa-version-banner')).toContainText('查看当前版 v3.0');

    // 7. Narrow screen (390x844) & No-JS verification on / and ?issue=2
    const noJsCtx = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const noJsPage = await noJsCtx.newPage();
    await noJsPage.goto('/');
    await expect(noJsPage.locator('#lead-article-title')).toHaveText(v3Title);
    const homeOverflow = await noJsPage.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    expect(homeOverflow.sw).toBeLessThanOrEqual(homeOverflow.iw + 1);

    await noJsPage.locator('.pa-issued-origin-link').click();
    await expect(noJsPage).toHaveURL(`/works/${leadSlug}/?issue=2`);
    await expect(noJsPage.locator('.pa-version-banner')).toBeVisible();
    await expect(noJsPage.locator('.pa-version-banner .pa-version-banner-meta')).toBeHidden();
    await noJsPage.locator('.pa-version-details > summary').click();
    await expect(noJsPage.locator('.pa-version-banner .pa-version-banner-meta')).toBeVisible();
    const oldOverflow = await noJsPage.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    expect(oldOverflow.sw).toBeLessThanOrEqual(oldOverflow.iw + 1);
    await noJsPage.locator('.pa-version-banner-cta').click();
    await expect(noJsPage).toHaveURL(`/works/${leadSlug}/`);
    await expect(noJsPage.locator('.pa-title')).toHaveText(v3Title);
    await noJsCtx.close();
  } finally {
    await cleanup();
  }
});
