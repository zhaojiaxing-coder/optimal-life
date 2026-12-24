import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { channels } from '@server/sources/channels';
import { discover, matchLink, prioritize, trustedChapter } from '@server/sources/discovery';
import { sync } from '@server/sources/sync';
import { reader } from '@server/sources/reader';
import {
  hash,
  createReader,
  readUrl,
  HttpError,
  collect,
  parseArticle,
  unique,
  type Job,
} from '@server/sources/service';
import { jobs as catalog, topics } from '@server/sources/catalog';

// Reader requirements: distinct articles, first switch sites, then consider retries.
const job = (url: string, topic = '股票'): Job => ({
  topic,
  url,
  titleMatch: /example/i,
  selector: 'article',
  guide: '阅读提示',
  publisher: '测试',
});
const html =
  '<title>Example</title><article>' +
  ['first', 'second', 'third', 'fourth']
    .map(
      (key) =>
        '<p>' +
        key +
        ' Educational article about cash flow and understanding published accounts.'.repeat(6) +
        '</p>',
    )
    .join('') +
  '</article>';
assert.throws(() => parseArticle(job('https://a.test'), '<title>Example</title><p>Login</p>'));
assert.throws(() => parseArticle(job('https://a.test'), html.replace('Example', 'Catalog')));
const sample = parseArticle(job('https://a.test'), html);
assert.equal(sample.body, undefined);
const illustrated = parseArticle(job('https://a.test/story'), html.replace('</article>', `
  <figure><img src="/chart.png"><figcaption>费用图</figcaption></figure>
  <iframe src="https://www.youtube.com/embed/SNJduzbAzdY" title="股票"></iframe>
  <img src="data:,no"><iframe src="https://ads.test/frame"></iframe>
  <aside><img src="https://ads.test/banner"></aside></article>`));
assert.deepEqual(illustrated.media, [
  { kind:'image', url:'https://a.test/chart.png', label:'费用图' },
  { kind:'video', url:'https://www.youtube.com/embed/SNJduzbAzdY', label:'股票' },
]);
assert.equal(illustrated.digest, sample.digest);
assert.equal(unique([sample, { ...sample, url: 'https://b.test', topic: '基金' }]).length, 1);
assert.equal(Object.keys(topics).length, 18);
for (const items of Object.values(topics)) {
  assert.ok(new Set(items.map((x) => new URL(x.url).host)).size >= 2);
}
const seen: string[] = [];
const busy = new Set<string>();
let max = 0;
const jobs = [
  job('https://a.test/403'),
  job('https://b.test/timeout'),
  job('https://c.test/ok'),
  job('https://a.test/other', '金融'),
  job('https://d.test/other', '基金'),
];
const done: string[] = [];
await collect(
  jobs,
  async (item) => {
    const host = new URL(item.url).host;
    if (busy.has(host)) throw new Error('overlap');
    busy.add(host);
    max = Math.max(max, busy.size);
    seen.push(item.url);
    await pause(5);
    busy.delete(host);
    if (item.url.endsWith('403')) throw new Error('HTTP 403');
    if (item.url.endsWith('timeout')) throw new Error('timeout');
    return parseArticle(item, html);
  },
  (item, result) => {
    if ('digest' in result) done.push(item.url);
  },
);
assert.ok(max >= 2 && max <= 3);
assert.deepEqual(
  seen.filter((s) => !s.endsWith('other')),
  jobs.slice(0, 3).map((x) => x.url),
);
assert.equal(done.length, 3);

// 403 pauses the host, even when a second URL on that same host comes first.
const blocked = [job('https://one.test/a'), job('https://one.test/b'), job('https://two.test/c')];
const tried: string[] = [];
await collect(
  blocked,
  async (j) => {
    tried.push(j.url);
    if (j.url.endsWith('/a')) throw new HttpError(403, null);
    return parseArticle(j, html);
  },
  () => {},
);
assert.deepEqual(tried, ['https://one.test/a', 'https://two.test/c']);
const licensed = {
  ...job('https://saylordotorg.github.io/text_test/sec.html'),
  format: 'saylor' as const,
  licensePage: 'https://saylordotorg.github.io/text_test/s00-license.html',
  selector: '#book-content',
};
const page = html.replace('<article>', '<article id="book-content">');
assert.equal(parseArticle(licensed, page, 'unavailable').body, undefined);
const accepted = parseArticle(
  licensed,
  page,
  '<div id="license"><a href="https://creativecommons.org/licenses/by-nc-sa/3.0/"></a></div>',
);
assert.ok(accepted.body?.includes('cash flow'));
assert.ok(!reader([{ ...accepted, title: '<script>alert(1)</script>' }], ['股票']).includes('<script>'));

// A long list of links under the first topic must not starve the other topics.
const order: string[] = [];
await collect(
  ['股票', '股票', '基金', '基金', 'AI', '养生健身'].map((t, i) => job('https://' + i + '.test/', t)),
  async (j) => {
    order.push(j.topic);
    return sample;
  },
  () => {},
);
assert.equal(new Set(order.slice(0, 4)).size, 4);

// A slow origin shouldn't monopolize its topic when another slot is free.
const slow: string[] = [];
let release!: () => void;
const gate = new Promise<void>((resolve) => {
  release = resolve;
});
const watchdog = setTimeout(() => {
  slow.push('deadline');
  release();
}, 1000);
await collect(
  [job('https://slow.test'), job('https://backup.test')],
  async (j) => {
    slow.push(j.url);
    if (j.url.includes('slow')) await gate;
    else release();
    return sample;
  },
  () => {},
  { hedgeMs: 10 },
);
clearTimeout(watchdog);
assert.deepEqual(slow, ['https://slow.test', 'https://backup.test']);

// Reader brief: external sites are allowed, investment recommendations aren't.
for (const c of channels) for (const rule of c.rules) assert.ok(Object.hasOwn(topics, rule[0]));
const social = channels.find((c) => c.kind === 'rss')!;
const rss =
  '<rss><channel>' +
  [
    '/park/',
    '/park/?utm_source=feed#part',
    'https://other.test/park/',
    '/park/?next=bad',
    'https://name@www.sociallifeproject.org/park/',
  ]
    .map((href) => '<item><title>How people use a park</title><link>' + href + '</link></item>')
    .join('') +
  '</channel></rss>';
assert.equal(discover(social, rss).items.length, 1);
assert.throws(() => discover(social, rss.slice(0, -6)));
const atom = channels.find((c) => c.publisher === 'Simon Willison')!;
const entries = discover(
  atom,
  '<feed><entry><title>Running local LLMs</title><link rel="self" href="/2026/Dec/1/feed/"/><link rel="alternate" href="/2026/Dec/1/article/"/></entry><entry><title>Release 1.0</title><link href="/2026/Dec/2/release/"/></entry></feed>',
);
assert.deepEqual(
  entries.items.map((l) => l.url),
  ['https://simonwillison.net/2026/Dec/1/article/'],
);
const investor = channels.find((c) => c.publisher === 'Investor.gov')!;
const link = { url: investor.url + '/index-funds', title: 'Index Funds' };
const fund = matchLink(investor, link)!;
assert.equal(fund.topic, '基金');
assert.throws(
  () =>
    parseArticle(
      fund,
      html
        .replace('Example', 'Index Funds')
        .replace('<article>', '<article><div class="field--name-body">')
        .replace('</article>', '</div></article>'),
    ),
  /主题/,
);
assert.throws(
  () =>
    parseArticle(
      { ...fund, selector: 'article' },
      html.replace('Example', 'Index Funds').replace('cash flow', 'benchmark. Top 5 stocks to buy'),
    ),
  /推介/,
);
assert.equal(trustedChapter(link), undefined);
assert.equal(
  trustedChapter({
    title: 'Group Dynamics',
    url: 'https://saylordotorg.github.io/text_personal-finance/s04-01-foo.html',
  }),
  undefined,
);
assert.deepEqual(
  prioritize([job('https://a.test'), job('https://b.test'), fund], [sample], 2).map((j) => j.url),
  [link.url, 'https://b.test'],
);
const originalFetch = globalThis.fetch;
try {
  let count = 0;
  globalThis.fetch = async (_, init) => {
    count++;
    if (count === 1) return new Response(html, { headers: { ETag: '"first"' } });
    assert.equal(new Headers(init?.headers).get('If-None-Match'), '"first"');
    return new Response(null, { status: 304 });
  };
  const read = createReader();
  const first = await read(job('https://a.test'));
  const second = await read(job('https://a.test'), first);
  assert.equal(second.unchanged, true);
  assert.equal(first.article, second.article);
  globalThis.fetch = async () => new Response(null, { status: 304 });
  await assert.rejects(() => readUrl('https://a.test'), /304/);
} finally {
  globalThis.fetch = originalFetch;
}

// A reserved alternative must be reachable even before the last slow task settles.
const attempts: string[] = [];
let unblock!: () => void;
const stall = new Promise<void>((r) => {
  unblock = r;
});
const fallbackDeadline = setTimeout(() => {
  attempts.push('deadline');
  unblock();
}, 1000);
await collect(
  [job('https://blocked.test'), job('https://waiting.test', 'AI')],
  async (j) => {
    attempts.push(j.url);
    if (j.url.includes('blocked')) throw new HttpError(403, null);
    if (j.url.includes('waiting')) await stall;
    else unblock();
    return sample;
  },
  () => {},
  { reserve: [job('https://ready.test')] },
);
clearTimeout(fallbackDeadline);
assert.deepEqual(attempts, ['https://blocked.test', 'https://waiting.test', 'https://ready.test']);

// The same denied site may also be the primary for another subject.
const switching: string[] = [];
await collect(
  [job('https://blocked.test/1'), job('https://blocked.test/2', '基金')],
  async (j) => {
    switching.push(j.url);
    if (j.url.includes('blocked')) throw new HttpError(429, '60');
    return sample;
  },
  () => {},
  { reserve: [job('https://other.test', '基金')] },
);
assert.deepEqual(switching, ['https://blocked.test/1', 'https://other.test']);

const ifec = channels.find((c) => c.url.includes('ifec.org.hk'))!;
const listing =
  '<a href="/web/sc/investment/understanding-products/funds/basics/valuation_funds.html">计算基金的价值</a>';
const valuation = discover(ifec, listing).items[0]!;
assert.equal(
  valuation.url,
  'https://www.ifec.org.hk/web/sc/investment/investment-products/funds/basics/valuation_funds.page',
);
assert.deepEqual(
  new Set(channels.flatMap((c) => c.rules.map((r) => r[0]))),
  new Set(Object.keys(topics)),
);

// Incremental contract: no duplicate page reads, preserve usable state when XML
// breaks, respect Retry-After across invocations, never persist unlicensed text.
const tmp = mkdtempSync(join(tmpdir(), 'source-test-'));
try {
  const write = (file: string, data: unknown) => writeFileSync(join(tmp, file), JSON.stringify(data));
  const read = (file: string) => JSON.parse(readFileSync(join(tmp, file), 'utf8'));
  // Targeted refill consults only relevant channels and never drops other topics.
  const selectedCalls: string[] = [];
  globalThis.fetch = async (url) => {
    selectedCalls.push(String(url));
    if (String(url) === ifec.url) return new Response(listing);
    if (String(url) === valuation.url)
      return new Response(
        html
          .replace('<article>', '<article class="main-content-page-body"><h1>计算基金的价值</h1>')
          .replace('cash flow', '资产净值'),
      );
    return new Response(null, { status: 404 });
  };
  const selected = await sync(tmp, { topic: '基金', limit: 1 });
  assert.equal(selected.summary.added, 1);
  assert.equal(selected.articles[0]?.title, '计算基金的价值');
  assert.ok(
    selectedCalls.every(
      (url) =>
        url === valuation.url ||
        catalog.some((j) => j.topic === '基金' && (j.url === url || j.licensePage === url)) ||
        channels.some((c) => c.url === url && c.rules.some((r) => r[0] === '基金')),
    ),
  );
  assert.equal((await sync(tmp, { offline: true })).articles.length, 1);
  rmSync(join(tmp, hash(valuation.url) + '.json'));
  const channelFile = 'channel-' + hash(social.url) + '.json';
  const cool = { checkedAt: new Date().toISOString(), retryAt: Date.now() + 3600000 };
  for (const j of catalog) write(hash(j.url) + '.json', { ...cool, failure: { status: 404 } });
  for (const c of channels)
    if (c !== social) write('channel-' + hash(c.url) + '.json', { ...cool, items: [] });
  const calls: string[] = [];
  const target = new URL('/park/', social.url).href;
  const raw = html
    .replace('Example', 'How people use a park')
    .replace('cash flow', 'people in public space');
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return new Response(String(url) === social.url ? rss : raw, { headers: { ETag: '"first"' } });
  };
  const first = await sync(tmp);
  assert.equal(first.summary.added, 1);
  assert.equal(first.summary.addedOffline, 0);
  assert.deepEqual(calls, [social.url, target]);
  assert.ok(!JSON.stringify(read(hash(target) + '.json')).includes('cash flow'));
  const firstHTML = readFileSync(join(tmp, 'index.html'), 'utf8');
  assert.ok(firstHTML.includes('最近先读什么') && firstHTML.includes('街区观察'));
  assert.equal((await sync(tmp)).summary.added, 0);
  await sync(tmp, { offline: true });
  assert.equal(readFileSync(join(tmp, 'index.html'), 'utf8'), firstHTML);
  assert.equal(calls.length, 2);
  const conditional: Array<string | null> = [];
  globalThis.fetch = async (url, init) => {
    conditional.push(new Headers(init?.headers).get('If-None-Match'));
    return String(url) === social.url
      ? new Response('<rss><channel>', { headers: { ETag: '"broken"' } })
      : new Response(null, { status: 304 });
  };
  const again = await sync(tmp, { refresh: true });
  assert.deepEqual(conditional, ['"first"', '"first"']);
  assert.equal(again.summary.channelFailures, 1);
  assert.equal(again.summary.unchanged, 1);
  assert.equal(read(channelFile).validators.etag, '"first"');
  assert.equal(read(channelFile).items.length, 1);
  assert.equal(again.report.distinct, 1);
  const before = Date.now();
  globalThis.fetch = async () => new Response(null, { status: 429, headers: { 'Retry-After': '7200' } });
  const denied = await sync(tmp, { refresh: true });
  assert.equal(denied.articles[0]?.stale, true);
  assert.ok(read(hash(target) + '.json').retryAt >= before + 7200000);
  assert.equal((await sync(tmp, { refresh: true })).summary.attempted, 0);
  assert.ok(!readFileSync(join(tmp, 'index.html'), 'utf8').includes('最近先读什么'));
} finally {
  globalThis.fetch = originalFetch;
  rmSync(tmp, { recursive: true, force: true });
}
console.log(
  '来源测试通过，覆盖 18 方向、多站并发与切换、投教筛选、许可、去重、条件请求、失败恢复和离线重建。',
);
