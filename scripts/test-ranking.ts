import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { jobs } from '@server/sources/catalog';
import { hash, type Article, parseArticle } from '@server/sources/service';
import {
  assess,
  cacheKey,
  rank,
  sample,
  type Assessment,
  rankedArticles,
  modelInput,
} from '@server/sources/ranking';
import { screen } from '@server/sources/screen';
import { reader } from '@server/sources/reader';

// Reader requirements: the model may suggest a reading priority, never release a
// draft, invent evidence or convert promotional advice into stock education.
const article: Article = {
  title: 'Decision Making',
  topic: '认知偏差与决策',
  url: 'https://example.org/a',
  guide: '如何减少会议中的信息损失？',
  publisher: '示例',
  language: '英文',
  characters: 580,
  digest: hash('v1'),
  fetchedAt: new Date().toISOString(),
  body: 'The group can vote privately before the meeting starts to avoid influence from the first speaker.\n\nA private vote helps reveal ideas that have not yet been discussed by the chair or the other members.',
};
const valid = {
  reason: '比较独立投票和公开表态，观察发言顺序如何影响集体判断。',
  limit: '需要看组织里不同成员是否真的能独立表达意见。',
  concept: '独立投票',
  evidence: 1,
  anchor: 'vote privately',
  transfer: 4,
  insight: 3,
  support: 2,
  risk: 'ordinary',
  promotion: false,
};
const excerpts = sample(article.body!);
const assessment = assess(article, excerpts, valid);
assert.equal(assessment.paragraph, 1);
assert.equal(assessment.verification, false);
assert.ok(assess({ ...article, topic: '基金' }, excerpts, valid).verification);
assert.ok(assess(article, excerpts, { ...valid, risk: 'important' }).verification);
for (const bad of [
  { reason: '本段能帮助回答什么具体问题？' },
  { evidence: 77 },
  { anchor: 'made up evidence' },
  { transfer: 9 },
  { reason: '立即买入这只股票，保证收益。' },
  { approved: true },
]) {
  assert.throws(() => assess(article, excerpts, { ...valid, ...bad }));
}
assert.notEqual(cacheKey(article), cacheKey({ ...article, body: article.body + ' changed' }));
assert.notEqual(cacheKey(article), cacheKey({ ...article, digest: hash('v2') }));
assert.equal(cacheKey(article), cacheKey({ ...article, fetchedAt: 'tomorrow' }));
const other = (name: string, topic: string, review: Assessment) => ({
  article: { ...article, topic, digest: hash(name), url: 'https://' + name + '.test' },
  review,
});
const top = other('a', '认知偏差与决策', assessment);
const weak = other(
  'b',
  '沟通与谈判',
  assess(article, excerpts, { ...valid, transfer: 1, insight: 1, support: 1 }),
);
const near = other('near', '人情世故', assessment);
const ad = other('ad', '股票', assess(article, excerpts, { ...valid, promotion: true }));
const stale = other('stale', '基金', assessment);
stale.article.stale = true;
const result = rank([weak, top, near, ad, stale]);
assert.equal(result.filter((r) => r.pick).length, 1);
assert.ok(result.find((r) => r.pick)?.score! > result.find((r) => r.article === weak.article)?.score!);
assert.ok(!result.some((r) => r.pick && [ad.article, stale.article].includes(r.article)));
assert.ok(result.some((r) => r.similar));

// A claim without a worked example or explicit comparison cannot earn the
// maximum support grade just because the model generated a 4.
const generous = assess(article, excerpts, { ...valid, support: 4 });
assert.ok(generous.support < 4);
// A reusable method should outrank an equally rated bare assertion. A single
// word such as "first" alone is not enough to claim a worked method.
const method = other('method', top.article.topic, { ...assessment, signals: ['示例', '方法'] });
const contested = rank([top, method]);
assert.equal(contested[0]!.article.digest, method.article.digest);
assert.equal(contested[0]!.transfer, 4);
assert.ok(contested[1]!.transfer < 4);
assert.equal(contested.filter((r) => r.pick).length, 1);
assert.equal(assess({ ...article, body: undefined }, excerpts, valid).anchor, undefined);

// Keep the shelf useful even when a single publisher dominates the feed.
const many = Array.from('甲乙丙丁戊己庚辛壬癸', (word, i) => {
  const candidate = other(String(i), word, { ...assessment, concept: word + word });
  if (i < 4) candidate.article.url = 'https://one.example/' + i;
  return candidate;
});
const shortlist = rank(many).filter((r) => r.pick);
assert.equal(shortlist.length, 7);
assert.ok(shortlist.filter((r) => r.article.url.startsWith('https://one.example/')).length <= 2);
assert.equal(rank([weak]).filter((r) => r.pick).length, 0);
const plan = { ranked: [{ key: cacheKey(article), review: assessment, score: 999 }] };
assert.equal(rankedArticles([article], plan).length, 1);
assert.ok(rankedArticles([article], plan)[0]!.score < 100);
assert.equal(rankedArticles([{ ...article, body: article.body + ' edit' }], plan).length, 0);
assert.equal(rankedArticles([{ ...article, stale: true }], plan).length, 0);
assert.deepEqual(Object.keys(modelInput(article, excerpts)).sort(), [
  'excerpts',
  'guide',
  'title',
  'topic',
]);
const book = jobs.find((j) => j.format === 'saylor' && j.topic === '认知偏差与决策')!;
const actual = {
  ...article,
  url: book.url,
  publisher: book.publisher,
  title: 'Faulty Decision Making',
  license: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
  basis: book.licensePage,
};
const dir = mkdtempSync(join(tmpdir(), 'rank-'));
const originalFetch = globalThis.fetch;
let network = 0,
  calls = 0;
try {
  globalThis.fetch = async () => {
    network++;
    throw new Error('禁止网络');
  };
  const fake = () => ({
    infer: async () => {
      calls++;
      return valid;
    },
    close: () => {},
  });
  const first = await screen(dir, [actual], new Map(), dir, true, fake);
  assert.equal(first.ranked.length, 1);
  const page = reader([actual], [actual.topic], [], rankedArticles([actual], first));
  assert.ok(page.includes('值得先读') && page.includes(valid.limit) && page.includes(valid.anchor));
  const replay = await screen(dir, [actual], new Map(), dir, true, fake);
  assert.equal(replay.cached, 1);
  assert.equal(calls, 1);
  assert.equal(
    (await screen(dir, [actual], new Map([[actual.digest, '已采用']]), dir, true, fake)).ranked.length,
    0,
  );
  const file = join(dir, 'screening', cacheKey(actual) + '.json');
  assert.ok(!readFileSync(file, 'utf8').includes('chair or the other members'));
  writeFileSync(file, '{');
  const fixed = await screen(dir, [actual], new Map(), dir, true, fake);
  assert.equal(fixed.calls, 1);
  const failed = await screen(
    dir,
    [{ ...actual, digest: hash('changed') }],
    new Map(),
    dir,
    true,
    () => ({ infer: async () => ({}), close: () => {} }),
  );
  assert.equal(failed.calls, 2);
  assert.equal(failed.ranked.length, 0);
  assert.equal(network, 0);
  // Link-only sources must be checked against the captured version, leave no
  // copied evidence, and honor the site's Retry-After for subsequent runs.
  const link = jobs.find((j) => j.publisher === '澳大利亚储备银行')!;
  const html =
    '<title>What is Money?</title><body>' +
    Array.from(
      { length: 4 },
      (_, i) => '<p>' + i + ' ' + article.body!.replace('\n\n', ' ') + '</p>',
    ).join('') +
    '</body>';
  const remote = parseArticle(link, html);
  let response = () => new Response(html);
  globalThis.fetch = async () => {
    network++;
    return response();
  };
  const offline = await screen(dir, [remote], new Map(), dir, true, fake);
  assert.equal(offline.fetched, 0);
  assert.equal(offline.ranked.length, 0);
  const online = await screen(dir, [remote], new Map(), dir, false, fake);
  assert.equal(online.ranked.length, 1);
  assert.ok(!JSON.stringify(online).includes(valid.anchor));
  assert.ok(
    !readFileSync(join(dir, 'screening', cacheKey(remote) + '.json'), 'utf8').includes(valid.anchor),
  );
  const changed = { ...remote, digest: hash('changed') };
  const mismatch = await screen(dir, [changed], new Map(), dir, false, fake);
  assert.equal(mismatch.calls, 0);
  assert.match(mismatch.skipped[0]!.reason, /有变/);
  response = () => new Response('', { status: 429, headers: { 'Retry-After': '60' } });
  await screen(dir, [changed], new Map(), dir, false, fake);
  const paused = await screen(dir, [changed, remote], new Map(), dir, false, fake);
  assert.equal(paused.fetched, 0);
  assert.equal(paused.cached, 1);
  assert.equal(network, 3);
} finally {
  globalThis.fetch = originalFetch;
  rmSync(dir, { recursive: true, force: true });
}
console.log('初审通过，含原文定位、推介拦截、复核、缓存失效和选题去重。');
