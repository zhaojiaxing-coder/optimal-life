import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseIssueNumber, readEdition, resolveEdition } from '../private/edition';
import { localDay } from '../src/storage/daily';
import { openLibrary, openStudy } from '../src/storage/database';
import { importFolder } from '../src/storage/import';
import { issue } from '../src/storage/read';

const port = '14331';
const baseURL = 'http://127.0.0.1:' + port;
test.use({ baseURL });

function makeTextWork(opts: {
  slug: string;
  version: string;
  title: string;
  subtitle?: string;
  deck: string;
  author: string;
  topic: string;
  publishedAt: string;
  readingMinutes: number;
  dailyIntro?: string;
  coverSrc?: string;
  body: string;
}) {
  const subtitleLine = opts.subtitle ? `subtitle: "${opts.subtitle}"\n` : '';
  const introLine = opts.dailyIntro ? `dailyIntro: "${opts.dailyIntro}"\n` : '';
  const coverBlock = opts.coverSrc
    ? `cover:
  src: "${opts.coverSrc}"
  width: 1024
  height: 768
  alt: "初版封面图"
  caption: "测试封面图注"
  credit: "摄影／测试供图"
  license: "CC BY 4.0"
  sourceUrl: "https://example.org/cover"
`
    : '';
  return `---
slug: ${opts.slug}
version: "${opts.version}"
status: ready
title: "${opts.title}"
${subtitleLine}deck: "${opts.deck}"
kind: essay
processingMode: original
topic: "${opts.topic}"
publishedAt: "${opts.publishedAt}"
readingMinutes: ${opts.readingMinutes}
${introLine}authors:
  - name: "${opts.author}"
${coverBlock}relatedWorks: []
aliases: []
questions:
  - "核心问题是什么？"
revisionLog:
  - version: "${opts.version}"
    date: "${opts.publishedAt}"
    summary: "版本 ${opts.version} 合成测试稿"
---

${opts.body}
`;
}

test('私人阅读层通用换刊：校验回退、防路径逃逸、四篇纯文字排版、全站导航与原刊回看', async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
  const temp = mkdtempSync(join(tmpdir(), 'optimal-edition-'));
  const root = join(temp, 'data');
  const db = openLibrary(root, true);
  const studyDb = openStudy(root, true);
  await importFolder(db, root, process.cwd(), true);

  const today = localDay();
  const oldLeadSlug = 'orig-issue2-lead';
  const oldSideSlug = 'orig-issue2-side';
  const newLeadSlug = 'edition2-new-lead';
  const newKnowSlug = 'edition2-new-knowledge';
  const newDiscSlug = 'edition2-new-discovery';
  const newArtSlug = 'edition2-new-art';
  const futureSlug = 'edition2-future-work';
  const draftSlug = 'edition2-draft-work';

  // 1. Seed frozen Issue 2 (with original lead v1.0 + original secondary work)
  const origDir = join(temp, 'orig-issue2');
  mkdirSync(join(origDir, 'works'), { recursive: true });
  mkdirSync(join(origDir, 'issues'), { recursive: true });
  mkdirSync(join(origDir, 'images'), { recursive: true });
  writeFileSync(
    join(origDir, 'images/orig-cover.jpg'),
    readFileSync('public/images/tomato-vine-wood.jpg'),
  );

  const oldLeadTitle = '原刊第二期晦涩主文';
  const oldLeadDeck = '原刊导语：这篇旧主文表达过绕，读者反馈不易读懂。';
  const oldTheme = '原刊旧专题';
  const oldNote = '原刊旧卷首语：这是最初发刊时写入数据库的固定编记。';

  writeFileSync(
    join(origDir, 'works/old-lead.md'),
    makeTextWork({
      slug: oldLeadSlug,
      version: '1.0',
      title: oldLeadTitle,
      deck: oldLeadDeck,
      author: '原刊作者甲',
      topic: oldTheme,
      publishedAt: today,
      readingMinutes: 4,
      coverSrc: '/images/orig-cover.jpg',
      body: '原刊主文初版正文第一段，用于验证冻结原刊、旧链接与续读进度。\n\n## 原刊章节\n\n原刊章节正文，确保旧进度锚点始终有效。',
    }),
  );
  writeFileSync(
    join(origDir, 'works/old-side.md'),
    makeTextWork({
      slug: oldSideSlug,
      version: '1.0',
      title: '原刊第二期旧副栏',
      deck: '原刊旧副栏导语。',
      author: '原刊作者乙',
      topic: '原刊副栏专题',
      publishedAt: today,
      readingMinutes: 3,
      body: '原刊旧副栏正文内容，用于验证原刊回看模式下的期次上下篇切换、侧栏同刊链接与返回原刊目录的行为保持一致。',
    }),
  );
  const origIssue2 = {
    issueNumber: 2,
    issueCode: '第 02 期',
    plannedDate: today,
    issuedAt: today,
    status: 'issued' as const,
    themeTitle: oldTheme,
    editorialNote: oldNote,
    leadWork: { slug: oldLeadSlug, version: '1.0', sectionLabel: '本期主文' },
    knowledgeWork: { slug: oldSideSlug, version: '1.0', sectionLabel: '生活' },
  };
  writeFileSync(join(origDir, 'issues/2.json'), JSON.stringify(origIssue2));
  await importFolder(db, root, origDir);

  // Import a newer revision (v2.0) of the OLD lead with dailyIntro to verify it cannot override the new edition
  const oldRevDir = join(temp, 'old-lead-v2');
  mkdirSync(join(oldRevDir, 'works'), { recursive: true });
  const oldRevTitle = '原刊旧主文修订二版';
  const oldRevIntro = '旧主文修订导语：绝不应盖过换刊后的新版卷首语。';
  writeFileSync(
    join(oldRevDir, 'works/old-lead-v2.md'),
    makeTextWork({
      slug: oldLeadSlug,
      version: '2.0',
      title: oldRevTitle,
      deck: '原刊旧主文修订导语。',
      author: '原刊作者甲',
      topic: oldTheme,
      publishedAt: today,
      readingMinutes: 5,
      dailyIntro: oldRevIntro,
      body: '原刊旧主文的修订二版正文内容，用于在换刊生效时确认不会盖过新版编排与新版卷首语，并在撤回换刊后正常恢复修订版展示。',
    }),
  );
  await importFolder(db, root, oldRevDir);

  // Record frozen reading progress on old lead v1.0
  const oldV1Row = db
    .prepare('SELECT headings FROM versions WHERE slug=? AND version=?')
    .get(oldLeadSlug, '1.0') as { headings: string };
  const oldV1Anchor = (JSON.parse(oldV1Row.headings) as Array<{ slug: string }>)[0]!.slug;
  studyDb
    .prepare('INSERT INTO progress(slug,version,anchor,updated) VALUES(?,?,?,?)')
    .run(oldLeadSlug, '1.0', oldV1Anchor, 200);

  // 2. Import 4 brand-new TEXT-ONLY works (no cover, no photos) + 1 future work + 1 draft work
  const newWorksDir = join(temp, 'new-works');
  mkdirSync(join(newWorksDir, 'works'), { recursive: true });
  const newWorks = [
    {
      slug: newLeadSlug,
      version: '1.0',
      title: '新版主文：把家常判断写清',
      subtitle: '四篇纯文字换刊测试主文',
      deck: '新版主文导语：用具体日常例子替代抽象术语，从头到尾顺畅读完。',
      author: '新版作者一',
      topic: '日常观察',
      readingMinutes: 6,
      body: '新版主文第一段，不含封面图，用于检验纯文字主文排版与文章页导航。\n\n## 第一节\n\n展开具体案例与比较边界。',
    },
    {
      slug: newKnowSlug,
      version: '1.0',
      title: '新版生活：厨房台面的三步整理',
      deck: '新版生活导语：把常用器具缩减到顺手的距离内。',
      author: '新版作者二',
      topic: '家居实践',
      readingMinutes: 4,
      body: '新版生活栏目正文，用于验证副栏双列纯文字对齐与上下篇切换。\n\n## 顺手原则\n\n减少拿取步骤比增加收纳盒更有效。',
    },
    {
      slug: newDiscSlug,
      version: '1.0',
      title: '新版见闻：社区旧书摊的傍晚',
      deck: '新版见闻导语：记录街角流动书摊如何维系熟客往来。',
      author: '新版作者三',
      topic: '城市见闻',
      readingMinutes: 5,
      body: '新版见闻栏目正文，无封面图，验证 discoveryWork 纯文字卡片与相邻卡片保持一致风格。\n\n## 摊位节奏\n\n傍晚六点后翻书的人最多。',
    },
    {
      slug: newArtSlug,
      version: '1.0',
      title: '新版欣赏：一段雨夜短散文',
      subtitle: '无图文字欣赏栏',
      deck: '新版欣赏导语：不配图片也能占满通栏，保留舒展的留白与阅读节奏。',
      author: '新版作者四',
      topic: '文字欣赏',
      readingMinutes: 3,
      body: '新版欣赏栏目正文，无封面且无图版，验证 artWork 纯文字通栏不会留下空白右半栏。\n\n## 听雨\n\n窗外檐水滴落的声音把夜晚分成了均匀的节拍。',
    },
  ];
  for (const w of newWorks) {
    writeFileSync(
      join(newWorksDir, `works/${w.slug}.md`),
      makeTextWork({ ...w, publishedAt: today }),
    );
  }
  writeFileSync(
    join(newWorksDir, `works/${futureSlug}.md`),
    makeTextWork({
      slug: futureSlug,
      version: '1.0',
      title: '未到期预排新稿',
      deck: '尚未到发布日期。',
      author: '未来作者',
      topic: '测试专题',
      publishedAt: '2099-01-01',
      readingMinutes: 4,
      body: '未到期测试稿正文内容，其发布日期设定在未来，用于验证换刊校验不会放行尚未到期的预排稿件进入当期编排。',
    }),
  );
  writeFileSync(
    join(newWorksDir, `works/${draftSlug}.md`),
    makeTextWork({
      slug: draftSlug,
      version: '1.0',
      title: '非就绪草稿测试',
      deck: '状态将被改为 draft。',
      author: '草稿作者',
      topic: '测试专题',
      publishedAt: today,
      readingMinutes: 4,
      body: '草稿测试正文内容，入库后将在测试数据库中改为 draft 状态，用于验证换刊校验会拒绝非 ready 状态的作品。',
    }),
  );
  await importFolder(db, root, newWorksDir);

  // Flip draftSlug to non-ready status in DB to verify non-ready rejection
  const draftRow = db
    .prepare('SELECT id, data FROM versions WHERE slug=? AND version=?')
    .get(draftSlug, '1.0') as { id: number; data: string };
  const draftMeta = JSON.parse(String(draftRow.data));
  draftMeta.status = 'draft';
  db.prepare('UPDATE versions SET data=? WHERE id=?').run(JSON.stringify(draftMeta), draftRow.id);

  // Snapshot original DB state to prove zero writes happen during edition resolution / browsing
  const beforeIssues = db.prepare('SELECT number, day, data FROM issues ORDER BY number').all();
  const beforeSlots = db
    .prepare('SELECT number, position, id FROM slots ORDER BY number, position')
    .all();
  const beforeProgress = studyDb
    .prepare('SELECT slug, version, anchor, updated FROM progress ORDER BY slug')
    .all();
  studyDb.close();

  const newTheme = '新版日常清晰读本';
  const newNote = '新版卷首语：本期刊物已整期换为四篇清晰易读的纯文字新作。';
  const validOverride = {
    issueNumber: 2,
    issueCode: '第 02 期',
    plannedDate: today,
    issuedAt: today,
    status: 'issued' as const,
    themeTitle: newTheme,
    editorialNote: newNote,
    leadWork: { slug: newLeadSlug, version: '1.0', sectionLabel: '本期主文' },
    knowledgeWork: { slug: newKnowSlug, version: '1.0', sectionLabel: '生活' },
    discoveryWork: { slug: newDiscSlug, version: '1.0', sectionLabel: '见闻' },
    artWork: { slug: newArtSlug, version: '1.0', sectionLabel: '欣赏' },
  };

  const editionsDir = join(root, 'editorial', 'editions');
  const editionFile = join(editionsDir, '2.json');
  const baseResolved2 = issue(db, 2)!;

  // 3. Unit-level validation, fallback, and path traversal checks
  expect(parseIssueNumber('../2')).toBeUndefined();
  expect(parseIssueNumber('0')).toBeUndefined();
  expect(parseIssueNumber('-2')).toBeUndefined();
  expect(parseIssueNumber('2.5')).toBeUndefined();
  expect(parseIssueNumber('abc')).toBeUndefined();
  expect(parseIssueNumber('2')).toBe(2);

  // Missing directory / file -> fallback
  expect(resolveEdition(db, baseResolved2, { root, day: today }).isOverridden).toBe(false);

  mkdirSync(editionsDir, { recursive: true });

  // Corrupt JSON -> fallback
  writeFileSync(editionFile, '{broken json');
  expect(resolveEdition(db, baseResolved2, { root, day: today }).isOverridden).toBe(false);

  // Negative validation cases -> all must fall back to original
  const invalidCases: Array<[string, Record<string, unknown>]> = [
    ['wrong issueNumber', { ...validOverride, issueNumber: 3 }],
    ['wrong issueCode', { ...validOverride, issueCode: '第 99 期' }],
    ['wrong plannedDate', { ...validOverride, plannedDate: '2025-01-01' }],
    ['wrong issuedAt', { ...validOverride, issuedAt: '2025-01-01' }],
    ['non-issued status', { ...validOverride, status: 'planned' }],
    [
      'duplicate slug across slots',
      {
        ...validOverride,
        knowledgeWork: { slug: newLeadSlug, version: '1.0', sectionLabel: '生活' },
      },
    ],
    [
      'missing work slug',
      {
        ...validOverride,
        artWork: { slug: 'does-not-exist', version: '1.0', sectionLabel: '欣赏' },
      },
    ],
    [
      'unmatched explicit version',
      {
        ...validOverride,
        leadWork: { slug: newLeadSlug, version: '9.9', sectionLabel: '本期主文' },
      },
    ],
    [
      'non-ready work status',
      {
        ...validOverride,
        discoveryWork: { slug: draftSlug, version: '1.0', sectionLabel: '见闻' },
      },
    ],
    [
      'future publishedAt work',
      {
        ...validOverride,
        artWork: { slug: futureSlug, version: '1.0', sectionLabel: '欣赏' },
      },
    ],
  ];
  for (const [label, payload] of invalidCases) {
    writeFileSync(editionFile, JSON.stringify(payload));
    const res = resolveEdition(db, baseResolved2, { root, day: today });
    expect(res.isOverridden, `expected fallback for ${label}`).toBe(false);
    expect(res.resolved.lead.work.data.slug, `expected original lead for ${label}`).toBe(
      oldLeadSlug,
    );
  }

  // Symlink escape -> must be rejected and fall back
  const outsideJson = join(temp, 'escaped.json');
  writeFileSync(outsideJson, JSON.stringify(validOverride));
  rmSync(editionFile, { force: true });
  symlinkSync(outsideJson, editionFile);
  expect(resolveEdition(db, baseResolved2, { root, day: today }).isOverridden).toBe(false);
  rmSync(editionFile, { force: true });

  // Valid regular file -> succeeds
  writeFileSync(editionFile, JSON.stringify(validOverride));
  const okEdition = readEdition(db, 2, { root, day: today })!;
  expect(okEdition.isOverridden).toBe(true);
  expect(okEdition.resolved.orderedSlots.map((s) => s.work.data.slug)).toEqual([
    newLeadSlug,
    newKnowSlug,
    newDiscSlug,
    newArtSlug,
  ]);
  expect(okEdition.original.lead.work.data.slug).toBe(oldLeadSlug);

  // 4. Start isolated private server and verify end-to-end pages, layout, navigation, original view & fallback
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

  let server: ChildProcess | undefined;
  try {
    server = await startServer();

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

    const homeAxeLight = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(homeAxeLight.violations).toEqual([]);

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

    const origAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(origAxe.violations).toEqual([]);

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
    if (server) await stopServer(server);
    db.close();
    rmSync(temp, { recursive: true, force: true });
  }
});
