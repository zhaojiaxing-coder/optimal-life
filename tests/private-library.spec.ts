import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listLibraryWorks, loadSourceDirectory } from '../private/library-index';
import { hash } from '../scripts/sources/service';
import { localDay } from '../src/storage/daily';
import { openLibrary, openStudy } from '../src/storage/database';
import { importFolder } from '../src/storage/import';

const port = '14332';
const baseURL = 'http://127.0.0.1:' + port;
test.use({ baseURL });

function makeWorkMd(opts: {
  slug: string;
  version: string;
  title: string;
  deck: string;
  topic: string;
  publishedAt: string;
  readingMinutes: number;
  body: string;
}) {
  return `---
slug: ${opts.slug}
version: "${opts.version}"
status: ready
title: "${opts.title}"
deck: "${opts.deck}"
kind: essay
processingMode: original
topic: "${opts.topic}"
publishedAt: "${opts.publishedAt}"
readingMinutes: ${opts.readingMinutes}
authors:
  - name: "文章库测试作者"
relatedWorks: []
aliases: []
questions:
  - "核心问题是什么？"
revisionLog:
  - version: "${opts.version}"
    date: "${opts.publishedAt}"
    summary: "版本 ${opts.version}"
---

${opts.body}
`;
}

test('私人站 /library/ 文章库：成稿全量排序与筛选、专题原文折叠检索、缺源降级、版本与未来稿隔离、双主题与响应式无障碍', async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(90000);
  const temp = mkdtempSync(join(tmpdir(), 'optimal-library-'));
  const root = join(temp, 'data');
  const db = openLibrary(root, true);
  openStudy(root, true).close();
  await importFolder(db, root, process.cwd(), true);

  const today = localDay();

  // Import reserve works (not in any issue), revised current work, future work, and draft work
  const extraDir = join(temp, 'extra');
  mkdirSync(join(extraDir, 'works'), { recursive: true });

  // 1) Reserve work A (older date, same topic as another work)
  writeFileSync(
    join(extraDir, 'works/reserve-alpha.md'),
    makeWorkMd({
      slug: 'reserve-alpha',
      version: '1.0',
      title: '未入刊成稿甲：旧日记录',
      deck: '导语甲：验证未选入期次的成稿也能在文章库直接读到。',
      topic: '家居观察',
      publishedAt: '2026-01-10',
      readingMinutes: 4,
      body: '未入刊成稿甲的完整合成正文内容，用于验证文章库按日期和 id 倒序排列并可直达正文页面。',
    }),
  );

  // 2) Reserve work B (today, earlier id)
  writeFileSync(
    join(extraDir, 'works/reserve-beta.md'),
    makeWorkMd({
      slug: 'reserve-beta',
      version: '1.0',
      title: '未入刊成稿乙：同日较早入库',
      deck: '导语乙：同日入库时，id 较大的会排在前面。',
      topic: '理财基础',
      publishedAt: today,
      readingMinutes: 6,
      body: '未入刊成稿乙的完整合成正文内容，用于验证同日期下按 id 倒序排序以及主题筛选功能。',
    }),
  );

  // 3) Reserve work C (today, higher id than B -> should sort before B)
  writeFileSync(
    join(extraDir, 'works/reserve-gamma.md'),
    makeWorkMd({
      slug: 'reserve-gamma',
      version: '1.0',
      title: '未入刊成稿丙：同日最新入库',
      deck: '导语丙：排在同日成稿最前面的最新储备稿件。',
      topic: '家居观察',
      publishedAt: today,
      readingMinutes: 5,
      body: '未入刊成稿丙的正文内容，用于验证最新入库且同主题的成稿排序在最前，并支持主题筛选。',
    }),
  );

  // 4) Revised work: v1.0 imported first, then v2.0 becomes current
  writeFileSync(
    join(extraDir, 'works/revised-work-v1.md'),
    makeWorkMd({
      slug: 'revised-library-item',
      version: '1.0',
      title: '历史初版旧题不应出现',
      deck: '旧版导语不应在文章库出现。',
      topic: '时间管理',
      publishedAt: '2026-01-05',
      readingMinutes: 3,
      body: '历史初版正文内容，完成正式修订之后，已被 v2.0 替代，不应作为重复条目出现在文章库列表中。',
    }),
  );

  // 5) Future-dated work -> must be excluded
  writeFileSync(
    join(extraDir, 'works/future-work.md'),
    makeWorkMd({
      slug: 'future-library-item',
      version: '1.0',
      title: '未来日期预排稿件不可见',
      deck: '未来日期导语不应露出。',
      topic: '时间管理',
      publishedAt: '2099-01-01',
      readingMinutes: 7,
      body: '这是专门为未来一期准备的测试稿件，发布日期尚未到来，即使正文已经写完，也不应出现在今天的文章库列表。',
    }),
  );

  // 6) Work whose status will be flipped to draft -> must be excluded
  writeFileSync(
    join(extraDir, 'works/draft-work.md'),
    makeWorkMd({
      slug: 'draft-library-item',
      version: '1.0',
      title: '非就绪草稿不可见',
      deck: '草稿导语不应露出。',
      topic: '时间管理',
      publishedAt: today,
      readingMinutes: 3,
      body: '草稿测试正文，导入后会在测试库改为 draft 状态，验证文章库仅展示 ready 稿件。',
    }),
  );

  await importFolder(db, root, extraDir);

  // Import v2.0 of revised-library-item so v1.0 is strictly historical
  const revDir = join(temp, 'rev2');
  mkdirSync(join(revDir, 'works'), { recursive: true });
  writeFileSync(
    join(revDir, 'works/revised-work-v2.md'),
    makeWorkMd({
      slug: 'revised-library-item',
      version: '2.0',
      title: '修订新版唯一成稿',
      deck: '新版导语：每个 slug 仅展示 current 最新一版。',
      topic: '时间管理',
      publishedAt: '2026-02-01',
      readingMinutes: 8,
      body: '修订新版正文内容，验证文章库对同一 slug 只展示 current 版本，不会把历史版一起列出。',
    }),
  );
  await importFolder(db, root, revDir);

  // Flip draft-library-item to draft in DB
  const draftRow = db
    .prepare('SELECT id, data FROM versions WHERE slug=? AND version=?')
    .get('draft-library-item', '1.0') as { id: number; data: string };
  const draftData = JSON.parse(String(draftRow.data));
  draftData.status = 'draft';
  db.prepare('UPDATE versions SET data=? WHERE id=?').run(JSON.stringify(draftData), draftRow.id);

  // Unit-check listLibraryWorks
  const listed = listLibraryWorks(db, today, root);
  const listedSlugs = listed.map((w) => w.slug);
  // The seed issue stays readable in archives, outside the main library.
  expect(listedSlugs).toHaveLength(4);
  expect(listedSlugs).not.toContain('tomato-chilling-comparison');
  expect(listedSlugs).toContain('reserve-alpha');
  expect(listedSlugs).toContain('reserve-beta');
  expect(listedSlugs).toContain('reserve-gamma');
  expect(listedSlugs).toContain('revised-library-item');
  expect(listedSlugs).not.toContain('future-library-item');
  expect(listedSlugs).not.toContain('draft-library-item');
  expect(listedSlugs.filter((s) => s === 'revised-library-item')).toHaveLength(1);
  expect(listed.find((w) => w.slug === 'revised-library-item')?.title).toBe('修订新版唯一成稿');
  // Verify descending order: date DESC, id DESC (reserve-gamma after reserve-beta in import -> higher id -> earlier in list)
  expect(listedSlugs.indexOf('reserve-gamma')).toBeLessThan(listedSlugs.indexOf('reserve-beta'));
  expect(listedSlugs.indexOf('reserve-beta')).toBeLessThan(
    listedSlugs.indexOf('revised-library-item'),
  );
  expect(listedSlugs.indexOf('revised-library-item')).toBeLessThan(
    listedSlugs.indexOf('reserve-alpha'),
  );

  // Unit-check loadSourceDirectory: missing -> unavailable
  expect(loadSourceDirectory({ root }).available).toBe(false);

  // Seed editorial/sources/index.json + individual file for /shelf#a<digest> verification
  const sourcesDir = join(root, 'editorial', 'sources');
  mkdirSync(sourcesDir, { recursive: true });
  const indexFile = join(sourcesDir, 'index.json');

  // Symlink escape check
  const escapedIndex = join(temp, 'escaped-index.json');
  writeFileSync(escapedIndex, JSON.stringify({ articles: [] }));
  symlinkSync(escapedIndex, indexFile);
  expect(loadSourceDirectory({ root }).available).toBe(false);
  rmSync(indexFile, { force: true });

  // Corrupt JSON check
  writeFileSync(indexFile, '{bad-json');
  expect(loadSourceDirectory({ root }).available).toBe(false);

  // Seed realistic sources index with valid, stale, invalid, and duplicate items + unexpected body field
  const fundUrl = 'https://example.org/mutual-funds-guide';
  const stockUrl = 'https://example.org/stocks-guide';
  const aiUrl = 'https://example.org/effective-agents-guide';
  const financeUrl = 'https://example.org/what-is-money-guide';
  const staleUrl = 'https://example.org/stale-item';
  const fundDigest = hash(fundUrl);
  const stockDigest = hash(stockUrl);
  const aiDigest = hash(aiUrl);
  const financeDigest = hash(financeUrl);

  const validSourceFixtures = [
    {
      topic: 'AI',
      publisher: 'Anthropic',
      url: aiUrl,
      title: 'Building effective agents',
      guide: '从任务能否预先拆成步骤，判断要不要用自主 Agent。',
      language: '英文',
      fetchedAt: '2026-12-16T00:00:00.000Z',
      digest: aiDigest,
      characters: 2100,
      offline: false,
      body: 'UNEXPECTED_RAW_BODY_MUST_NOT_APPEAR',
    },
    {
      topic: '基金',
      publisher: 'Saylor Academy · personal-finance',
      url: fundUrl,
      title: 'Mutual Funds',
      guide: '从共同基金的持有结构、费用和收益计算入门。',
      language: '英文',
      fetchedAt: '2026-12-16T00:00:00.000Z',
      digest: fundDigest,
      characters: 3200,
      offline: true,
    },
    {
      topic: '股票',
      publisher: 'Investor.gov',
      url: stockUrl,
      title: 'Stocks Basics',
      guide: '从股东的权利和风险认识股票。',
      language: '英文',
      fetchedAt: '2026-12-16T00:00:00.000Z',
      digest: stockDigest,
      characters: 1800,
      offline: false,
    },
    {
      topic: '金融',
      publisher: '澳大利亚储备银行',
      url: financeUrl,
      title: 'What is Money',
      guide: '纸币、银行存款为什么都能用来付款？先从货币的用途读起。',
      language: '英文',
      fetchedAt: '2026-12-16T00:00:00.000Z',
      digest: financeDigest,
      characters: 1950,
      offline: true,
    },
  ];

  // Also write corresponding <hash>.json files so /shelf#a<digest> loads cleanly when clicked
  for (const item of validSourceFixtures) {
    const { offline, ...articleData } = item;
    const storedArticle = offline
      ? {
          ...articleData,
          license: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
          basis: item.url,
          body: 'Sample offline educational paragraph for shelf testing.',
        }
      : { ...articleData, body: undefined };
    writeFileSync(
      join(sourcesDir, hash(item.url) + '.json'),
      JSON.stringify({ article: storedArticle }),
    );
  }

  writeFileSync(
    indexFile,
    JSON.stringify({
      articles: [
        ...validSourceFixtures,
        // Stale item -> must be skipped
        {
          topic: '基金',
          publisher: 'Stale Publisher',
          url: staleUrl,
          title: 'Stale Entry',
          guide: '这条失效导读不应显示在文章库。',
          digest: hash(staleUrl),
          offline: false,
          stale: true,
        },
        // Duplicate digest -> must be skipped
        {
          topic: '基金',
          publisher: 'Duplicate Digest Publisher',
          url: 'https://example.org/duplicate-digest-url',
          title: 'Dup Digest',
          guide: '重复摘要导读不应显示。',
          digest: fundDigest,
          offline: false,
        },
        // Duplicate URL -> must be skipped
        {
          topic: '股票',
          publisher: 'Duplicate URL Publisher',
          url: stockUrl,
          title: 'Dup URL',
          guide: '重复链接导读不应显示。',
          digest: hash('other-digest-same-url'),
          offline: false,
        },
        // Invalid digest -> must be skipped
        {
          topic: 'AI',
          publisher: 'Bad Digest Publisher',
          url: 'https://example.org/bad-digest',
          title: 'Bad Digest',
          guide: '无效摘要格式导读不应显示。',
          digest: 'not-a-sha256',
          offline: false,
        },
        // Non-https URL -> must be skipped
        {
          topic: '金融',
          publisher: 'Unsafe Protocol Publisher',
          url: 'javascript:alert(1)',
          title: 'Unsafe URL',
          guide: '危险协议链接导读不应显示。',
          digest: hash('unsafe'),
          offline: false,
        },
        // Empty guide -> must be skipped
        {
          topic: '金融',
          publisher: 'Empty Guide Publisher',
          url: 'https://example.org/empty-guide',
          title: 'Empty Guide',
          guide: '   ',
          digest: hash('empty-guide'),
          offline: false,
        },
      ],
    }),
  );

  // Unit-check loadSourceDirectory result
  const srcDir = loadSourceDirectory({ root });
  expect(srcDir.available).toBe(true);
  expect(srcDir.totalCount).toBe(4);
  expect(srcDir.offlineCount).toBe(2);
  expect(srcDir.skippedCount).toBe(6);
  // Ordered per catalog.ts: 金融 -> 股票 -> 基金 -> AI
  expect(srcDir.groups.map((g) => g.topic)).toEqual(['金融', '股票', '基金', 'AI']);
  expect(JSON.stringify(srcDir)).not.toContain('UNEXPECTED_RAW_BODY_MUST_NOT_APPEAR');

  // Snapshot DB tables to verify zero DB writes
  const beforeCurrent = db.prepare('SELECT slug, id FROM current ORDER BY slug').all();
  const beforeVersions = db.prepare('SELECT id, slug, version FROM versions ORDER BY id').all();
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
    // 1. Homepage PersonalTopBar & private sidebar direct entry to /library/
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const nav = page.locator('.pa-nav');
    for (const label of ['今日', '文章库', '往期', '检索', '书房', '选题书架']) {
      await expect(nav.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    const homeSidebarLink = page.locator('.pa-sidebar a[href="/library/"]');
    await expect(homeSidebarLink).toBeVisible();
    await homeSidebarLink.click();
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

    // Topic filter chip click
    await page.locator('[data-work-topic="家居观察"]').click();
    await expect(page.locator('[data-work-card]:visible')).toHaveCount(2);
    await expect(page.locator('[data-works-count]')).toContainText('已筛选「家居观察」');
    await page.locator('[data-work-topic=""]').click();
    await expect(page.locator('[data-works-count]')).toContainText('共 ' + listed.length + ' 篇');

    // Direct navigation to reserve work /works/reserve-gamma/
    await page.locator('.lib-work-title a[href="/works/reserve-gamma/"]').click();
    await expect(page).toHaveURL('/works/reserve-gamma/');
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
    const lightAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(lightAxe.violations).toEqual([]);

    await page.locator('details.pa-prefs > summary').click();
    await page.locator('details.pa-prefs [data-pref-key="theme"][data-pref-value="dark"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
    ).toBe('rgb(21, 33, 38)');
    const darkAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(darkAxe.violations).toEqual([]);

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

    const narrowAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(narrowAxe.violations).toEqual([]);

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
    await expect(page.locator('[data-work-card]')).toHaveCount(listed.length);
    await expect(page.locator('#sources-directory')).toContainText('专题原文目录暂不可用');
    const missingSourceAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(missingSourceAxe.violations).toEqual([]);
  } finally {
    await stopServer(server);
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
    rmSync(temp, { recursive: true, force: true });
  }
});
