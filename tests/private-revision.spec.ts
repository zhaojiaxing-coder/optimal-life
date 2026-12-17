import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveRevisedLead } from '../private/revision';
import { localDay } from '../src/storage/daily';
import { openLibrary, openStudy } from '../src/storage/database';
import { importFolder } from '../src/storage/import';
import { issue } from '../src/storage/read';

const port = '14330';
const baseURL = 'http://127.0.0.1:' + port;
test.use({ baseURL });

function makeWorkMarkdown(opts: {
  slug: string;
  version: string;
  title: string;
  deck: string;
  author: string;
  topic: string;
  publishedAt: string;
  readingMinutes: number;
  dailyIntro?: string;
  coverSrc?: string;
  coverWidth?: number;
  coverHeight?: number;
  coverAlt?: string;
  body: string;
}) {
  const introLine = opts.dailyIntro ? `dailyIntro: "${opts.dailyIntro}"\n` : '';
  const coverBlock = opts.coverSrc
    ? `cover:
  src: "${opts.coverSrc}"
  width: ${opts.coverWidth}
  height: ${opts.coverHeight}
  alt: "${opts.coverAlt ?? '封面图'}"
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
deck: "${opts.deck}"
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
  - "核心观察是什么？"
revisionLog:
  - version: "${opts.version}"
    date: "${opts.publishedAt}"
    summary: "版本 ${opts.version} 修订说明"
---

${opts.body}
`;
}

test('私人首页修订版展示与归档隔离、旧链接、旧进度及文章页导航', async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(90000);
  const temp = mkdtempSync(join(tmpdir(), 'optimal-revision-'));
  const root = join(temp, 'data');
  const db = openLibrary(root, true);
  const studyDb = openStudy(root, true);
  await importFolder(db, root, process.cwd(), true);

  const today = localDay();
  const leadSlug = 'field-notes-revision-demo';
  const sideSlugA = 'morning-route-two-streets';
  const sideSlugB = 'paris-movable-seating';
  const unrelatedSlug = 'unrelated-reserve-draft';

  // Seed Issue 2 with a flawed v1.0 lead (cover + short body + erroneous editorialNote) + secondary works
  const issue2Dir = join(temp, 'issue2');
  mkdirSync(join(issue2Dir, 'works'), { recursive: true });
  mkdirSync(join(issue2Dir, 'issues'), { recursive: true });
  mkdirSync(join(issue2Dir, 'images'), { recursive: true });
  writeFileSync(
    join(issue2Dir, 'images/v1-cover.jpg'),
    readFileSync('public/images/tomato-vine-wood.jpg'),
  );

  const oldTitle = '街角短稿初版标题';
  const oldDeck = '初版错误导语：这里记录了未核实的时间与数字。';
  const oldNote = '旧卷首语：初版事实有误的编记说明。';
  const oldAuthor = '初版作者甲';

  writeFileSync(
    join(issue2Dir, 'works/lead-v1.md'),
    makeWorkMarkdown({
      slug: leadSlug,
      version: '1.0',
      title: oldTitle,
      deck: oldDeck,
      author: oldAuthor,
      topic: '城市观察',
      publishedAt: today,
      readingMinutes: 2,
      coverSrc: '/images/v1-cover.jpg',
      coverWidth: 1024,
      coverHeight: 768,
      coverAlt: '初版横幅封面',
      body: `初版第一段正文，长度较短且尚未展开核对，用于记录当时发刊的原始版本状态。\n\n## 初版小节\n\n初版小节正文，用于验证旧阅读进度回跳以及历史归档回看链接行为是否保持不变。`,
    }),
  );

  writeFileSync(
    join(issue2Dir, 'works/unrelated.md'),
    makeWorkMarkdown({
      slug: unrelatedSlug,
      version: '1.0',
      title: '无关储备稿件标题',
      deck: '这篇储备稿件尚未发刊，不应出现在今日首页。',
      author: '储备作者',
      topic: '储备专题',
      publishedAt: today,
      readingMinutes: 6,
      body: '这是一篇独立储备稿件的正文内容，用于确认首页不会把无关或未发布稿件带入今日首页展示区域，也不应影响现有主文修订版逻辑。',
    }).replace('relatedWorks: []', 'dailySlot: leadWork\nrelatedWorks: []'),
  );

  const issue2 = {
    issueNumber: 2,
    issueCode: '第 02 期',
    plannedDate: today,
    issuedAt: today,
    status: 'issued' as const,
    themeTitle: '城市观察',
    editorialNote: oldNote,
    leadWork: { slug: leadSlug, version: '1.0', sectionLabel: '本期主文' },
    knowledgeWork: { slug: sideSlugA, version: '1.0', sectionLabel: '生活' },
    discoveryWork: { slug: sideSlugB, version: '1.0', sectionLabel: '见闻' },
  };
  writeFileSync(join(issue2Dir, 'issues/2.json'), JSON.stringify(issue2));
  await importFolder(db, root, issue2Dir);

  // Check unit-level invariants on resolveRevisedLead
  const resolvedIssue2 = issue(db, 2)!;
  // Same version as pinned -> undefined
  expect(resolveRevisedLead(db, resolvedIssue2, today)).toBeUndefined();

  // Save Continue Reading progress on frozen v1.0 of leadSlug
  const v1Row = db
    .prepare('SELECT headings FROM versions WHERE slug=? AND version=?')
    .get(leadSlug, '1.0') as { headings: string };
  const v1Anchor = (JSON.parse(v1Row.headings) as Array<{ slug: string }>)[0]!.slug;
  studyDb
    .prepare('INSERT INTO progress(slug,version,anchor,updated) VALUES(?,?,?,?)')
    .run(leadSlug, '1.0', v1Anchor, 100);
  studyDb.close();

  // Import a future-dated revision (2099-01-01): must NOT activate on today's home or banner
  const futureDir = join(temp, 'future');
  mkdirSync(join(futureDir, 'works'), { recursive: true });
  writeFileSync(
    join(futureDir, 'works/lead-future.md'),
    makeWorkMarkdown({
      slug: leadSlug,
      version: '1.5',
      title: '未到期预排标题',
      deck: '未到期导语不应提前出现在首页。',
      author: '未来作者',
      topic: '城市观察',
      publishedAt: '2099-01-01',
      readingMinutes: 9,
      body: '未到期修订版正文内容，发布日期尚未到来，不应在今天被提前展示出来，也不应在旧期次页面或首页中被链接出来。',
    }),
  );
  await importFolder(db, root, futureDir);
  expect(resolveRevisedLead(db, resolvedIssue2, today)).toBeUndefined();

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
    // Verify future-dated revision (2099-01-01) does NOT appear on / or trigger ?issue=2 banner over HTTP
    server = await startServer();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('#lead-article-title')).toHaveText(oldTitle);
    await expect(page.locator('.pa-revised-badge')).toHaveCount(0);
    await page.goto(`/works/${leadSlug}/?issue=2`);
    await expect(page.locator('.pa-version-banner')).toHaveCount(0);
    await stopServer(server);
    server = undefined;

    // Also test non-ready status in DB (simulating a draft row in current) -> must NOT activate
    const draftId = db
      .prepare('SELECT id FROM versions WHERE slug=? AND version=?')
      .get(leadSlug, '1.5') as { id: number };
    const draftData = JSON.parse(
      String(
        (db.prepare('SELECT data FROM versions WHERE id=?').get(draftId.id) as { data: string })
          .data,
      ),
    );
    draftData.publishedAt = today;
    draftData.status = 'draft';
    db.prepare('UPDATE versions SET data=? WHERE id=?').run(JSON.stringify(draftData), draftId.id);
    expect(resolveRevisedLead(db, resolvedIssue2, today)).toBeUndefined();

    // Also test "非后期另一期的已发版": if Issue 1's lead has a new version pinned in another issue, resolveRevisedLead(issue1) must ignore it
    const issue1Lead = issue(db, 1)!.lead.work.data;
    const laterIssueDir = join(temp, 'later-check');
    mkdirSync(join(laterIssueDir, 'works'), { recursive: true });
    writeFileSync(
      join(laterIssueDir, 'works/issued-elsewhere.md'),
      makeWorkMarkdown({
        slug: issue1Lead.slug,
        version: '9.0',
        title: '已发到别期的版本',
        deck: '此版本将模拟已发到另一期 slots 中。',
        author: '测试作者',
        topic: issue1Lead.topic,
        publishedAt: today,
        readingMinutes: 5,
        body: '一段满足最小字数要求的正文内容，用于验证已发到其他期次的版本不会冒充当期未发修订版。',
      }),
    );
    await importFolder(db, root, laterIssueDir);
    const tempCheckVersionId = (
      db
        .prepare('SELECT id FROM versions WHERE slug=? AND version=?')
        .get(issue1Lead.slug, '9.0') as { id: number }
    ).id;
    db.prepare('INSERT INTO slots(number, position, id) VALUES(?,?,?)').run(
      2,
      'artWork',
      tempCheckVersionId,
    );
    expect(resolveRevisedLead(db, issue(db, 1)!, today)).toBeUndefined();
    db.prepare('DELETE FROM slots WHERE number=2 AND position=?').run('artWork');

    // Now import v2.0 of leadSlug WITHOUT dailyIntro and WITHOUT cover (text-only revision)
    const rev2Dir = join(temp, 'rev2');
    mkdirSync(join(rev2Dir, 'works'), { recursive: true });
    const v2Title = '街角座椅的真实观察（修订版一）';
    const v2Deck = '核实原始记录后重写的导语：人们挪动椅子只差十厘米。';
    const v2Author = '修订作者乙';
    writeFileSync(
      join(rev2Dir, 'works/lead-v2.md'),
      makeWorkMarkdown({
        slug: leadSlug,
        version: '2.0',
        title: v2Title,
        deck: v2Deck,
        author: v2Author,
        topic: '公共空间',
        publishedAt: today,
        readingMinutes: 7,
        body: `核对一手田野笔记后重写的第一段正文，纠正文风与细节，并补充必要的观察语境与具体比较对象。\n\n## 修订后的第二章\n\n展开连续三周的实地观测结果与适用条件，说明为何此前导语判断失真。`,
      }),
    );
    await importFolder(db, root, rev2Dir);
    expect(resolveRevisedLead(db, resolvedIssue2, today)?.data.version).toBe('2.0');
    // Verify pinnedVersion in Issue 2 remains untouched at 1.0
    expect(issue(db, 2)!.lead.pinnedVersion).toBe('1.0');

    server = await startServer();

    // 1. Homepage (/) with v2.0 (no dailyIntro, no cover):
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(page.locator('#lead-article-title')).toHaveText(v2Title);
    await expect(page.locator('.lead-deck')).toHaveText(v2Deck);
    await expect(page.locator('#lead-article .meta-line')).toContainText(v2Author);
    await expect(page.locator('#lead-article .meta-line')).toContainText('约 7 分钟');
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
    await stopServer(server);
    const rev3Dir = join(temp, 'rev3');
    mkdirSync(join(rev3Dir, 'works'), { recursive: true });
    mkdirSync(join(rev3Dir, 'images'), { recursive: true });
    writeFileSync(
      join(rev3Dir, 'images/v3-cover.jpg'),
      readFileSync('public/images/paris-deux-chaises.jpg'),
    );
    const v3Title = '街角座椅的真实观察（终定修订）';
    const v3Deck = '终定修订导语：补充春季四次复核后的结论。';
    const v3Intro = '修订卷首语：本期主文已补充实地照片与原始记录。';
    const v3Author = '修订作者丙';
    writeFileSync(
      join(rev3Dir, 'works/lead-v3.md'),
      makeWorkMarkdown({
        slug: leadSlug,
        version: '3.0',
        title: v3Title,
        deck: v3Deck,
        author: v3Author,
        topic: '公共空间改造',
        publishedAt: today,
        readingMinutes: 8,
        dailyIntro: v3Intro,
        coverSrc: '/images/v3-cover.jpg',
        coverWidth: 1024,
        coverHeight: 733,
        coverAlt: '修订版春日长椅封面',
        body: `终定修订版第一段正文，包含完整依据与比较条件，适合读者独立阅读并据此核对相关观察记录。\n\n## 复核记录\n\n详细列出四次复核的条件与误差范围，保留完整来源与边界说明供进一步查证。`,
      }),
    );
    await importFolder(db, root, rev3Dir);
    server = await startServer();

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

    const homeAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(homeAxe.violations).toEqual([]);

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

    const articleAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(articleAxe.violations).toEqual([]);

    // Navigate to secondary work via sidebar, then click lead in sidebar (?issue=2)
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

    const oldIssueAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(oldIssueAxe.violations).toEqual([]);

    // Dark-mode Axe check on historical banner (including expanded details)
    await page.locator('details.pa-prefs > summary').click();
    await page.locator('details.pa-prefs [data-pref-key="theme"][data-pref-value="dark"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await details.locator('> summary').click();
    await expect(details).toHaveAttribute('open', '');
    const darkBannerAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(darkBannerAxe.violations).toEqual([]);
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
    if (server) await stopServer(server);
    db.close();
    rmSync(temp, { recursive: true, force: true });
  }
});
