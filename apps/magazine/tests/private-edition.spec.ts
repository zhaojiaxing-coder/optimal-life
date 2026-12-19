import { expect, test } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { localDay } from '@server/library/work-queries';
import { openStudy } from '@server/storage/database';
import { assertNoAxeViolations, createPrivateEnv } from './helpers/private-env';
import { seedEditionFixture } from './helpers/private-fixtures';

const port = '14331';
const baseURL = 'http://127.0.0.1:' + port;
test.use({ baseURL });

test('私人阅读层通用换刊：四篇纯文字排版、全站导航、原刊回看与运行期回滚', async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
  const { temp, root, db, start, cleanup } = await createPrivateEnv({
    prefix: 'optimal-edition-',
    port,
    request,
  });

  const today = localDay();
  const {
    oldLeadSlug,
    oldSideSlug,
    newLeadSlug,
    newKnowSlug,
    newDiscSlug,
    newArtSlug,
    oldLeadTitle,
    oldTheme,
    oldNote,
    oldRevTitle,
    oldRevIntro,
    oldV1Anchor,
    newWorks,
    newTheme,
    newNote,
    validOverride,
    editionsDir,
    editionFile,
  } = await seedEditionFixture(temp, root, db, today);

  // Snapshot original DB state to prove zero writes happen during edition resolution / browsing
  const beforeIssues = db.prepare('SELECT number, day, data FROM issues ORDER BY number').all();
  const beforeSlots = db
    .prepare('SELECT number, position, id FROM slots ORDER BY number, position')
    .all();
  const studySnapshot = openStudy(root, false, true);
  const beforeProgress = studySnapshot
    .prepare('SELECT slug, version, anchor, updated FROM progress ORDER BY slug')
    .all();
  studySnapshot.close();

  mkdirSync(editionsDir, { recursive: true });
  writeFileSync(editionFile, JSON.stringify(validOverride));

  // Start isolated private server and verify end-to-end pages, layout, navigation, original view & fallback
  try {
    await start();

    // 4a. Private homepage (/) uses new 4-work text-only edition, NOT old lead revision or old note
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(page.locator('#lead-article-title')).toHaveText(newWorks[0]!.title);
    await expect(page.locator('.lead-deck')).toHaveText(newWorks[0]!.deck);
    await expect(page.locator('.pa-issue-theme')).toHaveText(newTheme);
    await expect(page.locator('.pa-issue-note')).toHaveText(newNote);
    await expect(page.locator('.pa-revised-badge')).toHaveCount(0);
    await expect(page.locator('#issue-contents .section-subnote')).toHaveText('共收 3 篇');
    await expect(page.locator('.pa-issue-summary-meta')).toHaveText('本期共 4 篇');
    await expect(page.locator('[data-issue-card]')).toHaveCount(4);

    const issueMainText = await page.locator('.pa-issue-main').innerText();
    const issueMetaText = await page.locator('.pa-issue-meta-part').innerText();
    const issueTocText = await page.locator('.pa-issue-toc').innerText();
    for (const text of [issueMainText, issueMetaText, issueTocText]) {
      expect(text).not.toContain(oldLeadTitle);
      expect(text).not.toContain(oldRevTitle);
      expect(text).not.toContain(oldRevIntro);
      expect(text).not.toContain(oldNote);
    }

    // Frozen study progress link on / remains pointed to original v1.0
    await expect(page.locator('.resume-line a')).toContainText(oldLeadTitle);
    await expect(page.locator('.resume-line a')).toHaveAttribute(
      'href',
      `/works/${oldLeadSlug}/?v=1.0#${oldV1Anchor}`,
    );

    // 4-work all-text-only layout geometry on desktop (1440x900)
    const desktopLayout = await page.evaluate(() => {
      const lead = document.querySelector('#lead-article.pa-lead-spread--text-only')!;
      const pairCards = Array.from(document.querySelectorAll('.secondary-pair .editorial-card'));
      const banner = document.querySelector('.photo-banner.photo-banner--text-only')!;
      const bannerCopy = banner.querySelector('.photo-banner-copy')!;
      const leadRect = lead.getBoundingClientRect();
      const bannerRect = banner.getBoundingClientRect();
      const copyRect = bannerCopy.getBoundingClientRect();
      return {
        leadWidth: leadRect.width,
        pairCount: pairCards.length,
        allPairTextOnly: pairCards.every((el) => el.classList.contains('editorial-card--text-only')),
        bannerWidth: bannerRect.width,
        copyWidth: copyRect.width,
        copyFillRatio: copyRect.width / bannerRect.width,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    expect(desktopLayout.leadWidth).toBeGreaterThanOrEqual(780);
    expect(desktopLayout.pairCount).toBe(2);
    expect(desktopLayout.allPairTextOnly).toBe(true);
    expect(desktopLayout.bannerWidth).toBeGreaterThanOrEqual(780);
    expect(desktopLayout.copyFillRatio).toBeGreaterThanOrEqual(0.88);
    expect(desktopLayout.scrollWidth).toBeLessThanOrEqual(desktopLayout.innerWidth + 1);

    await assertNoAxeViolations(page, 'edition home light');

    // Narrow viewport (390x844) overflow check
    await page.setViewportSize({ width: 390, height: 844 });
    const narrowOverflow = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    expect(narrowOverflow.sw).toBeLessThanOrEqual(narrowOverflow.iw + 1);
    await page.setViewportSize({ width: 1440, height: 900 });

    // 4b. Issues list (/issues/) reflects new themeTitle & editorialNote for Issue 2
    await page.goto('/issues/');
    const issue2Card = page.locator('article', { hasText: '第 02 期' });
    await expect(issue2Card.locator('h2 a')).toHaveText(newTheme);
    await expect(issue2Card.locator('p')).toHaveText(newNote);
    await expect(page.locator('article', { hasText: '第 01 期' })).toBeVisible();

    // 4c. Single issue (/issues/2/) shows new edition and links to /issues/2/?original=1
    await issue2Card.locator('h2 a').click();
    await expect(page).toHaveURL('/issues/2/');
    await expect(page.locator('#lead-article-title')).toHaveText(newWorks[0]!.title);
    await expect(page.locator('.pa-edition-banner')).toHaveCount(0);
    const viewOriginalLink = page.locator('.pa-issue-meta-links a[href="/issues/2/?original=1"]');
    await expect(viewOriginalLink).toBeVisible();

    // 4d. Original issue (/issues/2/?original=1) shows frozen original and links back to /issues/2/
    await viewOriginalLink.click();
    await expect(page).toHaveURL('/issues/2/?original=1');
    await expect(page.locator('#lead-article-title')).toHaveText(oldLeadTitle);
    await expect(page.locator('.pa-issue-note')).toHaveText(oldNote);
    await expect(page.locator('.pa-issue-summary-meta')).toHaveText('本期共 2 篇');
    const editionBanner = page.locator('.pa-edition-banner');
    await expect(editionBanner).toBeVisible();
    await expect(editionBanner).toContainText('发刊原版');
    await expect(editionBanner.locator('a')).toHaveAttribute('href', '/issues/2/');

    await assertNoAxeViolations(page, 'edition original issue');

    // Clicking original article from /issues/2/?original=1 stays in original context
    await page.locator('.lead-cta').click();
    await expect(page).toHaveURL(`/works/${oldLeadSlug}/?issue=2&original=1`);
    await expect(page.locator('.pa-title')).toHaveText(oldLeadTitle);
    await expect(page.locator('.pa-crumb-issue')).toHaveAttribute('href', '/issues/2/?original=1');
    await expect(page.locator('.pa-related-card')).toHaveCount(1);
    await expect(page.locator('.pa-related-card').first()).toHaveAttribute(
      'href',
      `/works/${oldSideSlug}/?issue=2&original=1`,
    );

    // Return to /issues/2/?original=1 and click "返回新版" -> /issues/2/
    await page.locator('.pa-crumb-issue').click();
    await expect(page).toHaveURL('/issues/2/?original=1');
    await page.locator('.pa-edition-banner .pa-version-banner-cta').click();
    await expect(page).toHaveURL('/issues/2/');
    await expect(page.locator('#lead-article-title')).toHaveText(newWorks[0]!.title);

    // 4e. Article page navigation & prev/next pager across all 4 new works (with ?issue=2 AND without ?issue=)
    await page.locator('.lead-cta').click();
    await expect(page).toHaveURL(`/works/${newLeadSlug}/?issue=2`);
    await expect(page.locator('.pa-crumb-issue')).toHaveText('第 02 期');
    await expect(page.locator('.pa-crumb-issue')).toHaveAttribute('href', '/issues/2/');
    await expect(page.locator('.pa-related-card')).toHaveCount(3);
    await expect(page.locator('.issue-pager a[rel="prev"]')).toHaveCount(0);
    await expect(page.locator('.issue-pager a[rel="next"]')).toHaveAttribute(
      'href',
      `/works/${newKnowSlug}/?issue=2`,
    );

    // Walk forward through all 4 works via bottom pager
    await page.locator('.issue-pager a[rel="next"]').click();
    await expect(page).toHaveURL(`/works/${newKnowSlug}/?issue=2`);
    await expect(page.locator('.issue-pager a[rel="prev"]')).toHaveAttribute(
      'href',
      `/works/${newLeadSlug}/?issue=2`,
    );
    await expect(page.locator('.issue-pager a[rel="next"]')).toHaveAttribute(
      'href',
      `/works/${newDiscSlug}/?issue=2`,
    );

    await page.locator('.issue-pager a[rel="next"]').click();
    await expect(page).toHaveURL(`/works/${newDiscSlug}/?issue=2`);
    await expect(page.locator('.issue-pager a[rel="next"]')).toHaveAttribute(
      'href',
      `/works/${newArtSlug}/?issue=2`,
    );

    await page.locator('.issue-pager a[rel="next"]').click();
    await expect(page).toHaveURL(`/works/${newArtSlug}/?issue=2`);
    await expect(page.locator('.issue-pager a[rel="next"]')).toHaveCount(0);
    await expect(page.locator('.issue-pager a[rel="prev"]')).toHaveAttribute(
      'href',
      `/works/${newDiscSlug}/?issue=2`,
    );
    await expect(page.locator('.pager-home-row a')).toHaveAttribute('href', '/issues/2/');

    // Visiting a new work WITHOUT ?issue= still resolves Issue 2 new edition navigation
    await page.goto(`/works/${newLeadSlug}/`);
    await expect(page.locator('.pa-crumb-issue')).toHaveText('第 02 期');
    await expect(page.locator('.pa-related-card')).toHaveCount(3);
    await expect(page.locator('.issue-pager a[rel="next"]')).toHaveAttribute(
      'href',
      `/works/${newKnowSlug}/?issue=2`,
    );

    // 4f. Legacy ?issue=2 link to an ORIGINAL work still renders original frozen v1.0
    await page.goto('/library/');
    for (const slug of [oldLeadSlug, oldSideSlug, 'tomato-chilling-comparison']) {
      await expect(page.locator(`[data-work-card] a[href="/works/${slug}/"]`)).toHaveCount(0);
    }
    for (const item of newWorks) {
      await expect(page.locator('.lib-work-title')).toContainText([item.title]);
    }
    await page.goto(`/works/${oldLeadSlug}/?issue=2`);
    await expect(page.locator('.pa-title')).toHaveText(oldLeadTitle);
    await expect(page.locator('.pa-crumb-issue')).toHaveAttribute('href', '/issues/2/?original=1');
    await expect(page.locator('.pa-related-card')).toHaveCount(1);
    await expect(page.locator('.pa-related-card').first()).toHaveAttribute(
      'href',
      `/works/${oldSideSlug}/?issue=2&original=1`,
    );

    // Frozen study progress link (?v=1.0#anchor) still opens original v1.0
    await page.goto(`/works/${oldLeadSlug}/?v=1.0#${oldV1Anchor}`);
    await expect(page.locator('.pa-title')).toHaveText(oldLeadTitle);
    await expect(page.locator('.pa-crumb-issue')).toHaveAttribute('href', '/issues/2/?original=1');

    // Invalid / traversal issue params return 404 cleanly
    expect((await request.get('/issues/0/')).status()).toBe(404);
    expect((await request.get(`/works/${newLeadSlug}/?issue=..%2F2`)).status()).toBe(404);

    // 4g. Runtime fallback when override file becomes invalid or is removed (rollback)
    writeFileSync(editionFile, '{"broken": true}');
    await page.goto('/library/');
    await expect(page.locator('.lib-work-title')).toContainText([oldRevTitle]);
    await page.goto('/issues/2/');
    await expect(page.locator('#lead-article-title')).toHaveText(oldLeadTitle);
    await expect(page.locator('.pa-edition-banner')).toHaveCount(0);

    rmSync(editionFile, { force: true });
    await page.goto('/issues/2/');
    await expect(page.locator('#lead-article-title')).toHaveText(oldLeadTitle);
    await page.goto('/issues/2/?original=1');
    await expect(page.locator('#lead-article-title')).toHaveText(oldLeadTitle);
    await expect(page.locator('.pa-edition-banner')).toHaveCount(0);
    await page.goto('/issues/');
    await expect(page.locator('article', { hasText: '第 02 期' }).locator('h2 a')).toHaveText(
      oldTheme,
    );
    // After rollback, homepage falls back to original Issue 2 (with old lead's v2.0 revision active again)
    await page.goto('/');
    await expect(page.locator('#lead-article-title')).toHaveText(oldRevTitle);
    await expect(page.locator('.pa-revised-badge')).toHaveText('修订版');

    // 5. Verify DB tables (issues, slots, study progress) remained completely untouched
    const studyCheck = openStudy(root, false, true);
    try {
      expect(db.prepare('SELECT number, day, data FROM issues ORDER BY number').all()).toEqual(
        beforeIssues,
      );
      expect(
        db.prepare('SELECT number, position, id FROM slots ORDER BY number, position').all(),
      ).toEqual(beforeSlots);
      expect(
        studyCheck.prepare('SELECT slug, version, anchor, updated FROM progress ORDER BY slug').all(),
      ).toEqual(beforeProgress);
    } finally {
      studyCheck.close();
    }
  } finally {
    await cleanup();
  }
});
