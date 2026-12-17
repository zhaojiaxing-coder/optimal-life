import { load } from 'cheerio';
import { channels, type Channel } from './channels';
import { host, promotesProducts, type Article, type Job } from './service';

export interface Link {
  url: string;
  title: string;
  published?: string;
}

function canonical(channel: Channel, href: string) {
  const url = URL.parse(href, channel.url);
  const base = new URL(channel.url);
  if (!url || url.origin !== base.origin || url.username || url.password) return;
  url.hash = '';
  if (url.hostname === 'www.ifec.org.hk') {
    const legacy =
      /^\/web\/sc\/(?:financial-products\/)?investment\/(?:understanding-products\/)?funds\/basics\/([a-z_-]+)\.html$/;
    url.pathname = url.pathname.replace(
      legacy,
      '/web/sc/investment/investment-products/funds/basics/$1.page',
    );
  }
  // FINRA still lists the old slug. Only map the verified in-site move.
  if (
    url.href === 'https://www.finra.org/investors/investing/investment-products/exchange-traded-products'
  )
    url.pathname = '/investors/investing/investment-products/exchange-traded-funds-and-products';
  for (const key of [...url.searchParams.keys()]) {
    if (!/^(utm_\w+|fbclid|gclid)$/i.test(key)) return;
    url.searchParams.delete(key);
  }
  if (channel.textbook && !url.href.startsWith(base.href)) return;
  if (!channel.path.test(channel.textbook ? url.href.slice(base.href.length) : url.pathname)) return;
  return url.href;
}

export function matchLink(channel: Channel, link: Link): Job | undefined {
  const { title, url, published } = link;
  if (canonical(channel, url) !== url || !title || title.length > 220 || promotesProducts(title)) return;
  const rule = channel.rules.find(([, match]) => match.test(title));
  if (!rule) return;
  const [topic, , contentMatch, reason, guide] = rule;
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]");
  return {
    topic,
    publisher: channel.publisher,
    url,
    guide,
    selector: channel.selector,
    heading: channel.heading,
    titleMatch: new RegExp(escaped, 'i'),
    contentMatch,
    discovery: { channel: channel.url, title, reason, published },
    ...(channel.textbook ? { format: 'saylor', licensePage: channel.url + 's00-license.html' } : {}),
  };
}

// Reconstruct the job from checked-in policies, never from permissions in the index.
export function trustedChapter(meta: Pick<Article, 'url' | 'title'>) {
  const channel = channels.find((c) => c.textbook && meta.url.startsWith(c.url));
  if (!channel) return;
  return matchLink(channel, meta);
}

export function discover(channel: Channel, text: string) {
  const atom = channel.kind === 'atom';
  const xml = channel.kind !== 'directory';
  if (xml && !(atom ? /<\/feed>\s*$/ : /<\/rss>\s*$/).test(text)) throw new Error('订阅源不完整');
  const $ = load(text, xml ? { xml: true } : {});
  const entries = $(atom ? 'feed > entry' : xml ? 'rss > channel > item' : 'a[href]');
  if (!entries.length) throw new Error('未识别来源结构');
  const links = new Map<string, Link>();
  let scanned = 0;
  let repeated = 0;
  for (const node of entries.toArray()) {
    const el = $(node);
    const href = atom
      ? el.find('link[rel="alternate"],link:not([rel])').first().attr('href')
      : xml
        ? el.find('link').first().text().trim()
        : el.attr('href');
    const url = href && canonical(channel, href);
    if (!url) continue;
    scanned++;
    let title = (xml ? el.find('title').first().text() : el.text()).replace(/\s+/g, ' ').trim();
    if (new URL(channel.url).hostname === 'www.bankofengland.co.uk') title = title.split(/(?<=\?)/)[0]!;
    const date = xml
      ? el
          .find(atom ? 'published' : 'pubDate')
          .first()
          .text()
      : '';
    const published = Number.isFinite(Date.parse(date)) ? new Date(date).toISOString() : undefined;
    const link = { url, title, published };
    if (!matchLink(channel, link)) continue;
    if (links.has(url)) repeated++;
    else links.set(url, link);
  }
  if (!scanned) throw new Error('来源地址结构不符');
  const items = [...links.values()].sort(
    (a, b) =>
      channel.rules.findIndex(([, m]) => m.test(a.title)) -
      channel.rules.findIndex(([, m]) => m.test(b.title)),
  );
  return { scanned, repeated, items };
}

// Each pass starts with the least stocked subjects. Within a subject prefer a
// different publisher and a new question over another example of an old one.
export function prioritize(queue: Job[], articles: Article[], limit: number) {
  const remaining = [...queue];
  const ordered: Job[] = [];
  const inventory = articles.map((a) => ({
    topic: a.topic,
    site: host(a),
    reason: a.discovery?.reason,
  }));
  while (remaining.length && ordered.length < limit) {
    const rank = (job: Job) => {
      const group = inventory.filter((a) => a.topic === job.topic);
      return [
        ordered.filter((a) => a.topic === job.topic).length,
        group.length,
        Number(group.some((a) => a.reason === job.discovery?.reason)),
        Number(group.some((a) => a.site === host(job))),
        ordered.filter((a) => host(a) === host(job)).length,
      ];
    };
    const scored = remaining.map((job) => ({ job, score: rank(job) }));
    scored.sort((a, b) => {
      for (const [i, n] of a.score.entries()) if (n !== b.score[i]) return n - b.score[i]!;
      return 0;
    });
    const chosen = scored[0]!.job;
    ordered.push(chosen);
    remaining.splice(remaining.indexOf(chosen), 1);
    inventory.push({ topic: chosen.topic, site: host(chosen), reason: chosen.discovery?.reason });
  }
  return ordered;
}
