import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { digest, openLibrary, objectFile } from '@server/storage/database';
import { addReviewedText, importFolder, indexWork } from '@server/storage/import';
import { issue, work } from '@server/library/work-queries';
import { search, rebuild } from '@server/search/search';
import { jobs } from '@server/sources/catalog';
import { draft, review, approve, candidates } from '@server/editorial/review';
import { daily } from '@server/publishing/daily';
import { localDay } from '@server/library/work-queries';
import { LEAD_MIN_EFFECTIVE_CHARS, effectiveVisibleChars, effectiveVisibleCharsFromHtml, extractMarkdownBody } from '@server/publishing/reading-length';

// docs/system-research B3 and docs/content-sourcing-research §3: use an isolated, offline cache.
// There is intentionally no study.sqlite and no network client.
const root = mkdtempSync(join(tmpdir(), 'daily-'));
const db = openLibrary(root, true);
const dir = join(root, 'editorial/sources');
const job = jobs.find((j) => j.topic === '认知偏差与决策' && j.format === 'saylor')!;
const article = {
  url: job.url,
  topic: job.topic,
  publisher: job.publisher,
  title: 'Faulty Decision Making',
  language: '英文',
  fetchedAt: '2025-09-03T09:30:00Z',
  digest: digest('fake source'),
  license: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
  basis: job.licensePage,
  body: 'Escalation of commitment means continuing despite contrary evidence. '.repeat(15),
};
const file = join(dir, digest(article.url) + '.json');
const id = article.digest.slice(0, 10);
function buildDeepBody(leadClaim: string, label: string) {
  const paragraphs = [leadClaim, '## 新的起点', '仓外芦苇田，从新的起点重算下一步的时间。'];
  const scenes = ['地铁站口', '菜市场摊位', '社区图书馆', '医院挂号处', '老街修车铺', '轮渡码头'];
  for (let i = 1; i <= 38; i++) {
    const scene = scenes[i % scenes.length];
    paragraphs.push(
      `${label}第${i}节观察：在${scene}记下第${i}组具体对照数据、停留分钟数与天气变化，` +
        `区分原有依据只覆盖的温度与样本范围，对比多花${i * 3}分钟绕行或提前核对清单的现实代价，` +
        `再推演下周三下班时段按同一条件走一遍时该怎样重新权衡。`,
    );
  }
  return paragraphs.join('\n\n');
}
function reviewedMd(opts: {
  slug: string;
  slot: 'leadWork' | 'knowledgeWork' | 'discoveryWork' | 'artWork';
  readingMinutes: number;
  body: string;
  url: string;
  sourceDigest: string;
  reviewDigest: string;
}) {
  const meta = {
    slug: opts.slug,
    version: '1.0',
    title: '历史候补 · ' + opts.slug,
    deck: '验证历史入库稿件的深度下限与选取边界。',
    authors: [{ name: '合成验收样本' }],
    status: 'ready',
    kind: 'essay',
    processingMode: 'original',
    topic: '认知偏差与决策',
    publishedAt: '2020-01-01',
    readingMinutes: opts.readingMinutes,
    dailySlot: opts.slot,
    reviewDigest: opts.reviewDigest,
    sourceDigest: opts.sourceDigest,
    questions: ['这个条件成立的边界在哪里？'],
    sources: [
      {
        title: 'Synthetic Source ' + opts.slug,
        url: opts.url,
        language: '英文',
        accessNote: '离线测试样本',
        verifiedAt: '2020-01-01',
      },
    ],
    revisionLog: [{ version: '1.0', date: '2020-01-01', summary: '合成样本' }],
  };
  return '---\n' + JSON.stringify(meta) + '\n---\n' + opts.body.trim() + '\n';
}
function cache(data: object, failure = false) {
  writeFileSync(
    file,
    JSON.stringify({
      article: data,
      checkedAt: article.fetchedAt,
      failure: failure ? { status: 429 } : undefined,
    }),
  );
  writeFileSync(
    join(dir, 'index.json'),
    JSON.stringify({
      articles: [
        { ...article, body: undefined, offline: true, file: digest(article.url) + '.json' },
      ],
    }),
  );
}
try {
  const now = new Date();
  assert.equal(localDay(new Date(2026, 0, 2, 0, 1)), '2026-01-02');
  assert.equal(daily(db, root).state, 'waiting');
  assert.equal(issue(db), undefined);
  mkdirSync(dir, { recursive: true });
  cache({ ...article, body: undefined });
  assert.throws(() => draft(root, id), /正文/);
  cache({ ...article, license: 'unknown' });
  assert.throws(() => draft(root, id), /许可/);
  cache(article, true);
  assert.throws(() => draft(root, id), /失败/);
  cache(article);
  assert.equal(candidates(root, db)[0]?.status, '可建稿');
  const path = draft(root, id);
  assert.equal(candidates(root, db)[0]?.status, '已有草稿');
  const data = JSON.parse(readFileSync(path, 'utf8'));
  const claim = '有了反面证据，仍然坚持原来的选择。';
  const deepBody = buildDeepBody(claim, '主文样本');
  assert.ok(effectiveVisibleChars(deepBody) >= LEAD_MIN_EFFECTIVE_CHARS);
  assert.equal(effectiveVisibleChars('<script>' + deepBody + '</script>'), 0);
  assert.equal(effectiveVisibleChars('甲' + '！'.repeat(1900)), 1);
  assert.equal(effectiveVisibleChars('&nbsp;'.repeat(400)), 0);
  assert.equal(effectiveVisibleChars('甲' + '&nbsp;'.repeat(1900)), 1);
  assert.equal(effectiveVisibleChars('<h2>' + '甲'.repeat(2000) + '</h2>'), 0);
  assert.equal(
    effectiveVisibleChars('# 标题一\n\n## 标题二\n\n标题三\n===\n\n标题四\n---\n\n<h2>标题五</h2>'),
    0,
  );
  Object.assign(data, {
    slug: 'weekend',
    title: '还要搭进下个周末吗',
    author: '合成验收样本',
    deck: '重新选择下一个周末的去处。',
    question: '下一步值得吗？',
    intro: '周末读一读选择的代价。',
    risk: 'ordinary',
    claim,
    locator: 'despite contrary evidence',
    note: '对照用内部注记',
    body: deepBody,
  });
  const edit = (change = {}) => writeFileSync(path, JSON.stringify({ ...data, ...change }));
  edit({ unresolved: ['还需复核署名'] });
  assert.throws(() => review(root, id), /待审/);
  edit({ risk: 'important' });
  assert.throws(() => review(root, id), /待审/);
  edit({ locator: 'no such locator' });
  assert.throws(() => review(root, id), /原文/);
  edit({ claim: '稿中不存在的句子' });
  assert.throws(() => review(root, id), /稿件/);
  // Short leadWork (>= 80 chars so it passes basic schema, but < 2800 effective chars),
  // markup/whitespace/duplicate-paragraph padding, and secondary slot minimum.
  edit({
    body:
      claim +
      '\n\n## 新的起点\n\n' +
      '仓外芦苇田，只有两分钟阅读长度的短浅草稿，缺少实验对照、适用边界与日常迁移推演，' +
      '不足以作为一期值得慢读的主文来刊发，但此前能够通过八十字基础校对。',
  });
  assert.throws(() => review(root, id), /待扩写/);
  await assert.rejects(approve(db, root, id, '0'.repeat(64), 'machine'), /待扩写/);
  const paddedBlock =
    '同一段用来重复灌水凑字数的空话，加上粗体与空白和链接标记依然没有新增实质内容。';
  edit({
    body:
      claim +
      '\n\n' +
      ('## 重复标题\n\n**' + paddedBlock + '** [参考](https://example.com/long-padding-url)\n\n   ').repeat(
        40,
      ),
  });
  assert.throws(() => review(root, id), /待扩写/);
  edit({
    body:
      claim +
      '\n' +
      '单换行重复灌水句，同样不应计入主文有效正文，反复出现也不会增加阅读深度。\n'.repeat(60),
  });
  assert.throws(() => review(root, id), /待扩写/);
  edit({ body: claim + '\n\n' + '甲' + '！'.repeat(1900) });
  assert.throws(() => review(root, id), /待扩写/);
  edit({ body: claim + '\n\n' + '&nbsp;'.repeat(400) });
  assert.throws(() => review(root, id), /待扩写/);
  edit({ body: claim + '\n\n<script>' + deepBody + '</script>' });
  assert.throws(() => review(root, id), /待扩写/);
  edit({
    dailySlot: 'knowledgeWork',
    body: claim + '\n\n' + '副栏短稿同样需要达到最低正文时长才可通过。'.repeat(3),
  });
  assert.throws(() => review(root, id), /待扩写/);
  // The personal edition requires five full minutes, seven for a lead, and caps text at twenty.
  for (const [slot, n, ok] of [
    ['knowledgeWork', 1999, false], ['knowledgeWork', 2000, true],
    ['leadWork', 2799, false], ['leadWork', 2800, true],
    ['leadWork', 8000, true], ['knowledgeWork', 8001, false],
  ] as const) {
    edit({dailySlot: slot, body: claim + '文'.repeat(n - effectiveVisibleChars(claim))});
    if (ok) assert.ok(review(root, id).hash);
    else assert.throws(() => review(root, id), /待扩写|需精简/);
  }
  edit();
  // A media-only upstream change must prevent a stale text-only approval.
  cache({ ...article, media: [{kind: 'image', url:'https://example.org/chart.png', label:'原图'}] });
  assert.throws(() => review(root, id), /图文导入/);
  cache(article);
  assert.equal(draft(root, id), path);
  const check = review(root, id);
  assert.equal(search(db, '芦苇田').length, 0);
  edit({ body: data.body + '改动' });
  await assert.rejects(approve(db, root, id, check.hash, 'machine'), /变化/);
  edit();
  cache({ ...article, body: article.body + 'new version' });
  assert.throws(() => review(root, id), /变化/);
  cache(article);
  await approve(db, root, id, check.hash, 'machine');
  await approve(db, root, id, check.hash, 'machine');
  assert.equal(candidates(root, db)[0]?.status, '已采用');
  assert.equal(search(db, '芦苇田').length, 1);
  assert.equal(search(db, '内部注记').length, 0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM versions').get()?.n, 1);
  edit({ version: '2.0', body: '<script>' + data.body + '</script>' });
  assert.throws(() => review(root, id), /待扩写/);
  edit({ version: '2.0', dailySlot: 'knowledgeWork', body: '<script>' + data.body + '</script>' });
  assert.throws(() => review(root, id), /待扩写/);
  edit({ slug: 'clone' });
  await assert.rejects(approve(db, root, id, review(root, id).hash, 'machine'), /重复/);
  renameSync(dir, join(root, 'offline'));
  assert.equal(daily(db, root, now, true).state, 'preview');
  assert.equal(issue(db), undefined);
  // An interruption between issue and slot insertion must roll back the entire issue.
  db.exec("CREATE TRIGGER interrupt BEFORE INSERT ON slots BEGIN SELECT RAISE(ABORT,'中断'); END");
  assert.throws(() => daily(db, root), /中断/);
  assert.equal(issue(db), undefined);
  const startup = await promisify(execFile)(
    process.execPath,
    ['--import', 'tsx', 'apps/magazine/cli/daily.ts', 'startup'],
    {
      env: { ...process.env, OPTIMAL_LIFE_HOME: root },
    },
  );
  assert.match(startup.stderr, /中断/);
  assert.match(startup.stderr, /仍启动私人站/);
  assert.equal(issue(db), undefined);
  db.exec('DROP TRIGGER interrupt');
  const run = () =>
    promisify(execFile)(process.execPath, ['--import', 'tsx', 'apps/magazine/cli/daily.ts', 'publish'], {
      env: { ...process.env, OPTIMAL_LIFE_HOME: root },
    });
  await Promise.all([run(), run()]);
  const original = issue(db)!;
  assert.equal(original.issue.issueNumber, 1);
  assert.equal(original.issue.issuedAt, localDay(now));
  assert.equal(original.lead.work.data.slug, 'weekend');
  assert.equal(original.secondarySlots.length, 0);
  assert.equal(daily(db, root).state, 'issued');
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  assert.equal(daily(db, root, tomorrow).state, 'waiting');
  assert.deepEqual(issue(db), original);
  // Persisted historical short & duplicate-padded reviewDigest leads (even with forged readingMinutes)
  // are skipped without deleting/rewriting, keep previous issue when no qualified lead exists,
  // allow short reviewDigest secondary slots, and advance to a qualified reviewDigest candidate.
  const dupHistPara =
    '这是一段用于测试历史入库稿件重复灌水检测的固定段落，重复二十五次也不会产生新观点。';
  await addReviewedText(
    db,
    root,
    reviewedMd({
      slug: 'hist-short-forged',
      slot: 'leadWork',
      readingMinutes: 15,
      body: claim + '\n\n这篇历史主文虽然把阅读时间标成了十五分钟，但实际正文只有一百多字。'.repeat(2),
      url: 'https://example.com/hist-short-forged',
      sourceDigest: digest('hist-short-forged-src'),
      reviewDigest: digest('hist-short-forged-rev'),
    }),
    claim,
  );
  await addReviewedText(
    db,
    root,
    reviewedMd({
      slug: 'hist-dup-padded',
      slot: 'leadWork',
      readingMinutes: 12,
      body: claim + '\n\n' + ('## 灌水节\n\n' + dupHistPara + '\n\n').repeat(25),
      url: 'https://example.com/hist-dup-padded',
      sourceDigest: digest('hist-dup-padded-src'),
      reviewDigest: digest('hist-dup-padded-rev'),
    }),
    claim,
  );
  await addReviewedText(
    db,
    root,
    reviewedMd({
      slug: 'hist-punct-padded',
      slot: 'leadWork',
      readingMinutes: 10,
      body: claim + '\n\n' + '甲' + '！'.repeat(1900) + '\n\n' + '&nbsp;'.repeat(400),
      url: 'https://example.com/hist-punct-padded',
      sourceDigest: digest('hist-punct-padded-src'),
      reviewDigest: digest('hist-punct-padded-rev'),
    }),
    claim,
  );
  await addReviewedText(
    db,
    root,
    reviewedMd({
      slug: 'hist-side',
      slot: 'artWork',
      readingMinutes: 6,
      body: claim + '文'.repeat(2150),
      url: 'https://example.com/hist-side',
      sourceDigest: digest('hist-side-src'),
      reviewDigest: digest('hist-side-rev'),
    }),
    claim,
  );
  const waitOnShort = daily(db, root, tomorrow);
  assert.equal(waitOnShort.state, 'waiting');
  assert.equal(waitOnShort.leads, 0);
  assert.equal(waitOnShort.skipped.length, 3);
  assert.match(waitOnShort.skipped[0]!, /hist-short-forged.*待扩写.*建议/);
  assert.match(waitOnShort.skipped[1]!, /hist-dup-padded.*待扩写.*建议/);
  assert.match(waitOnShort.skipped[2]!, /hist-punct-padded.*待扩写.*建议/);
  assert.equal(work(db, 'hist-short-forged')?.data.status, 'ready');
  assert.equal(work(db, 'hist-dup-padded')?.data.status, 'ready');
  assert.equal(work(db, 'hist-punct-padded')?.data.status, 'ready');
  assert.ok(
    effectiveVisibleCharsFromHtml(work(db, 'hist-punct-padded')!.html) < LEAD_MIN_EFFECTIVE_CHARS,
  );
  assert.deepEqual(issue(db), original);
  await addReviewedText(
    db,
    root,
    reviewedMd({
      slug: 'hist-qualified',
      slot: 'leadWork',
      readingMinutes: 6,
      body: buildDeepBody(claim, '合格候补'),
      url: 'https://example.com/hist-qualified',
      sourceDigest: digest('hist-qualified-src'),
      reviewDigest: digest('hist-qualified-rev'),
    }),
    claim,
  );
  const fallbackRun = daily(db, root, tomorrow);
  assert.equal(fallbackRun.state, 'published');
  assert.equal(fallbackRun.leads, 0);
  assert.equal(fallbackRun.skipped.length, 3);
  const issue2 = issue(db)!;
  assert.equal(issue2.issue.issueNumber, 2);
  assert.equal(issue2.lead.work.data.slug, 'hist-qualified');
  assert.equal(issue2.issue.artWork?.slug, 'hist-side');
  assert.deepEqual(issue(db, 1), original);
  // Missing media in a lead and secondary slot, revision of an already used slug, no repeat,
  // and manual imports without reviewDigest must pass the same length check.
  const dayAfter = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
  const folder = join(root, 'input');
  mkdirSync(join(folder, 'works'), { recursive: true });
  mkdirSync(join(folder, 'images'));
  const image = readFileSync('apps/magazine/sites/demo/public/images/tomato-vine-wood.jpg');
  writeFileSync(join(folder, 'images/photo.jpg'), image);
  const rawEssay = readFileSync('apps/magazine/sites/demo/content/works/morning-route-two-streets.md', 'utf8');
  assert.ok(effectiveVisibleChars(extractMarkdownBody(rawEssay)) < LEAD_MIN_EFFECTIVE_CHARS);
  const essay = rawEssay
    .replace(/relatedWorks:[\s\S]*?(?=^[a-zA-Z])/m, 'relatedWorks: []\n')
    .replace('version: "1.0"', 'version: "2.0"')
    .replace('2026-12-16', '2020-01-01');
  for (const [slug, slot, photo] of [
    ['weekend', 'leadWork', false],
    ['bad', 'leadWork', true],
    ['side', 'discoveryWork', true],
    ['too-short', 'leadWork', false],
    ['good', 'leadWork', false],
    ['spare', 'knowledgeWork', false],
  ] as const) {
    writeFileSync(
      join(folder, 'works', slug + '.md'),
      essay.replace('slug: morning-route-two-streets', 'slug: ' + slug + '\ndailySlot: ' + slot) +
        (slug === 'too-short' ? '' : '\n\n' + deepBody) +
        (photo ? '\n\n![照片](/images/photo.jpg)' : ''),
    );
  }
  await importFolder(db, root, folder);
  rmSync(objectFile(root, digest(image)));
  db.exec('DROP TABLE search');
  assert.throws(() => daily(db, root, dayAfter), /search|索引/);
  assert.deepEqual(issue(db, 1), original);
  assert.deepEqual(issue(db, 2), issue2);
  rebuild(db, indexWork);
  const result = daily(db, root, dayAfter);
  assert.equal(result.skipped.length, 6);
  assert.ok(result.skipped.some((s) => s.startsWith('too-short · ')));
  assert.ok(result.skipped.some((s) => s.startsWith('bad · ')));
  assert.ok(result.skipped.some((s) => s.startsWith('side · ')));
  assert.equal(daily(db, root, dayAfter).leads, 0);
  assert.equal(issue(db)!.lead.work.data.slug, 'good');
  assert.equal(issue(db)!.issue.knowledgeWork?.slug, 'spare');
  assert.equal(issue(db)!.issue.discoveryWork, undefined);
  assert.deepEqual(issue(db, 1), original);
  assert.deepEqual(issue(db, 2), issue2);
  assert.equal(existsSync(join(root, 'study.sqlite')), false);
  // addReviewedText handles works without sources or sourceDigest safely and does not equate empty source lists.
  const noSourceMd = (slugName: string) =>
    '---\n' +
    JSON.stringify({
      slug: slugName,
      version: '1.0',
      title: '无来源稿件 · ' + slugName,
      deck: '验证空来源与无摘要场景不会抛错或误判相等。',
      authors: [{ name: '测试作者' }],
      status: 'ready',
      kind: 'essay',
      processingMode: 'original',
      topic: '日常观察',
      publishedAt: '2020-01-01',
      readingMinutes: 5,
      sources: [],
      revisionLog: [{ version: '1.0', date: '2020-01-01', summary: '初版' }],
    }) +
    '\n---\n' +
    claim +
    '\n\n' +
    '这是用于验证无来源和无摘要场景的独立正文段落。'.repeat(5) +
    '\n';
  await addReviewedText(db, root, noSourceMd('no-src-a'), claim);
  await addReviewedText(db, root, noSourceMd('no-src-b'), claim);
  assert.equal(work(db, 'no-src-a')?.data.slug, 'no-src-a');
  assert.equal(work(db, 'no-src-b')?.data.slug, 'no-src-b');
  console.log(
    '通过 · 审核隔离、主文深度下限与去重防伪、历史短稿跳过与候补接替、来源变更、去重、离线发刊、回滚、同日并发、缺稿和缺图回退、旧期冻结、副栏与手动稿统一检查',
  );
} finally {
  db.close();
  rmSync(root, { recursive: true, force: true });
}
