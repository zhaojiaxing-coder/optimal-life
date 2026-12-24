import { load } from 'cheerio';
import { digest } from '@server/storage/database';

export interface Job {
  topic: string;
  publisher: string;
  url: string;
  guide: string;
  selector: string;
  titleMatch: RegExp;
  discovery?: Discovery;
  contentMatch?: RegExp;
  heading?: string;

  licensePage?: string;
  format?: 'markdown' | 'saylor' | 'hawaii';
}

export interface Discovery {
  channel: string;
  title: string;
  reason: string;
  published?: string;
}

export const needsReview = (topic: string) => /金融|股票|基金|法律|养生|健康|医疗|风险管理/.test(topic);

export interface Article {
  discovery?: Discovery;
  stale?: boolean;
  media?: { kind: 'image' | 'video' | 'table'; url: string; label: string }[];
  topic: string;
  publisher: string;
  url: string;
  title: string;
  guide: string;
  language: string;
  fetchedAt: string;
  digest: string;
  characters: number;
  body?: string;
  license?: string;
  basis?: string;
  notice?: string;
  author?: string;
  published?: string;
}

const clean = (value: string) => value.replace(/\s+/g, ' ').trim();
export const hash = (text: string): string => digest(text);

export function parseRetryAfterMs(header?: string | null, now = Date.now()): number | undefined {
  if (!header) return undefined;
  const trimmed = header.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed) * 1000;
  const at = Date.parse(trimmed);
  return Number.isFinite(at) ? Math.max(0, at - now) : undefined;
}

export function retryAtFromHeader(
  header?: string | null,
  now = Date.now(),
  fallbackMs = 3_600_000,
): number {
  return now + (parseRetryAfterMs(header, now) ?? fallbackMs);
}

export function parseArticle(job: Job, raw: string, permission = ''): Article {
  return extract(job, raw, permission).article;
}

export function extract(job: Job, raw: string, permission = '') {
  const { topic, publisher, url, guide, format, licensePage } = job;
  const md = format === 'markdown';
  const $ = load(md ? '' : raw);
  const title = clean(
    md
      ? raw.split('\n')[0]!.replace(/^#\s*/, '')
      : $(job.heading ?? 'title')
          .first()
          .text(),
  );
  if (!job.titleMatch.test(title)) throw new Error('题名不符：' + title.slice(0, 100));
  // Collect references before dropping figures from the text digest. No asset fetch or embed.
  const media: NonNullable<Article['media']> = [];
  const seenMedia = new Set<string>();
  $(job.selector).first().find('img,video,iframe,table').each((_, el) => {
    const node = $(el);
    if (node.closest('nav,footer,aside,form,.sidebar,.navbar').length) return;
    const table = node.is('table');
    const raw = table ? url : node.attr('src') || node.attr('data-src') || node.find('source').first().attr('src');
    if (!raw || !URL.canParse(raw, url)) return;
    const link = new URL(raw, url);
    if (link.protocol !== 'https:' || link.username || link.password) return;
    if (node.is('iframe') && !/^(?:www\.)?(?:youtube(?:-nocookie)?\.com|player\.vimeo\.com)$/.test(link.hostname)) return;
    if (!table && seenMedia.has(link.href)) return;
    seenMedia.add(link.href);
    const caption = node.closest('figure,.figure,.table').find('figcaption,.title').first().text();
    const label = clean(caption || node.attr('alt') || node.attr('title') || node.find('caption').text()).slice(0, 160);
    media.push({ kind: table ? 'table' : node.is('img') ? 'image' : 'video', url: link.href, label });
  });
  $(
    'script,template,style,nav,footer,form,aside,button,figure,.sidebar,.navbar,.references,.footnote,.copyright',
  ).remove();
  const main = $(job.selector).first();
  const breaks = new URL(url).hostname === 'paulgraham.com';
  if (breaks) main.find('br').replaceWith('\n');
  const paragraphs = breaks
    ? main
        .text()
        .split(/\n\s*\n/)
        .map(clean)
    : md
      ? raw.split(/\n\s*\n/)
      : main
          .find('p')
          .toArray()
          .map((p) => clean($(p).text()));
  const content = paragraphs.filter((p) => p.length >= 20).join('\n\n');
  if (content.length < 550 || paragraphs.filter((p) => p.length > 35).length < 3) {
    throw new Error('正文不足 ' + content.length);
  }
  if (job.contentMatch && !job.contentMatch.test(content)) throw new Error('正文缺少主题依据');
  if (job.discovery || /股票|基金|金融/.test(topic)) {
    const distinct = new Set(paragraphs.filter((p) => p.length > 35));
    if (
      distinct.size < 3 ||
      promotesProducts(title) ||
      (/股票|基金|金融/.test(topic) && promotesProducts(content))
    ) {
      throw new Error('内容重复或包含推介');
    }
  }
  const article: Article = {
    discovery: job.discovery,
    topic,
    publisher,
    url,
    title,
    guide,
    fetchedAt: new Date().toISOString(),
    language: /[\u4e00-\u9fff]/.test(title) ? '中文' : '英文',
    digest: hash(clean(content)),
    characters: content.length,
    author: $('meta[name=author]').attr('content') || undefined,
    published: $('meta[property="article:published_time"]').attr('content') || job.discovery?.published,
  };
  if (media.length) article.media = media;
  // Retain only allowlisted educational text after verifying its specific license.
  const cc = 'https://creativecommons.org/licenses/by-nc-sa/3.0/';
  if (
    format === 'saylor' &&
    licensePage === new URL('s00-license.html', url).href &&
    load(permission)('#license a[href="' + cc + '"]').length &&
    main.is('#book-content')
  ) {
    article.license = cc;
    article.basis = licensePage;
  } else if (
    format === 'hawaii' &&
    $('a[rel=license][href="https://creativecommons.org/licenses/by-nc-sa/4.0/"]').length
  ) {
    article.license = 'https://creativecommons.org/licenses/by-nc-sa/4.0/';
    article.basis = url;
  } else if (
    md &&
    licensePage &&
    permission.includes('MIT License') &&
    permission.includes('Copyright (c) Microsoft Corporation.') &&
    permission.includes('THE SOFTWARE IS PROVIDED')
  ) {
    article.license = 'MIT';
    article.basis = licensePage;
    article.notice = permission;
  }
  if (article.license) {
    article.body = md
      ? raw
      : main
          .find('h2,h3,h4,p,li')
          .toArray()
          .filter((el) => !$(el).parents('li,table,blockquote').length)
          .map((el) => clean($(el).text()))
          .filter(Boolean)
          .join('\n\n');
  }
  return { article, content };
}

export function unique(items: Article[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.digest) || seen.has(item.url)) return false;
    seen.add(item.digest);
    seen.add(item.url);
    return true;
  });
}

export class HttpError extends Error {
  constructor(
    public status: number,
    public after: string | null,
  ) {
    super('HTTP ' + status);
  }
}

export function promotesProducts(text: string) {
  return /荐[股基]|推荐买入|买入评级|目标价|涨停|翻倍牛股|基金排行|必买|\b(price targets?|target price|buy (now|today|these)|stocks? to (buy|sell)|funds? to buy|stock picks?|top \d+ (stocks?|funds?)|best (mutual )?(funds?|stocks?)|sponsored)\b/i.test(
    text,
  );
}

export interface Validators {
  etag?: string;
  modified?: string;
}
export async function readUrl(url: string, previous: Validators = {}) {
  const headers: Record<string, string> = {};
  if (previous.etag) headers['If-None-Match'] = previous.etag;
  else if (previous.modified) headers['If-Modified-Since'] = previous.modified;
  const response = await fetch(url, { signal: AbortSignal.timeout(18000), redirect: 'error', headers });
  if (response.status === 304 && Object.keys(headers).length) return;
  const validators = {
    etag: response.headers.get('etag') ?? undefined,
    modified: response.headers.get('last-modified') ?? undefined,
  };
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new HttpError(response.status, response.headers.get('retry-after'));
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 4_000_000) {
      await response.body.cancel();
      throw new Error('超出单篇大小限制');
    }
    chunks.push(Buffer.from(chunk));
  }
  return { text: Buffer.concat(chunks).toString('utf8'), validators };
}

export function createReader() {
  const permissions = new Map<string, string>();
  return async (job: Job, previous?: { article?: Article; validators?: Validators }) => {
    const basis = job.licensePage;
    if (basis && !permissions.has(basis)) {
      const permission = await readUrl(basis);
      if (!permission) throw new Error('缺少许可页');
      permissions.set(basis, permission.text);
    }
    // A separately hosted license may have changed even if the chapter has not.
    const page = await readUrl(job.url, !basis && previous?.article ? previous.validators : undefined);
    if (!page) {
      if (!previous?.article) throw new Error('缺少缓存');
      return { article: previous.article, validators: previous.validators, unchanged: true };
    }
    return {
      article: parseArticle(job, page.text, basis ? permissions.get(basis) : ''),
      validators: page.validators,
    };
  };
}

export interface Failure {
  error: string;
  status?: number;
  after?: string | null;
}

type Task = { topic: string; url: string };
export const host = (task: { url: string }) => new URL(task.url).hostname;

// Prefer an unserved topic. If a site stalls, let a different host take one spare slot.
export async function collect<T extends Task, R>(
  jobs: T[],
  read: (job: T) => Promise<R>,
  save: (job: T, result: R | Failure) => void,
  {
    hedgeMs = 2500,
    paused = new Set<string>(),
    reserve = [],
  }: {
    hedgeMs?: number;
    paused?: Set<string>;
    reserve?: T[];
  } = {},
) {
  const pending = [...jobs];
  const busy = new Map<string, { done: Promise<void>; topic: string; start: number }>();
  const served = new Map<string, number>();
  const alternatives = new Map<string, T>();
  for (const task of reserve) {
    if (
      !alternatives.has(task.topic) &&
      jobs.some((j) => j.topic === task.topic) &&
      !jobs.some((j) => j.topic === task.topic && host(j) === host(task))
    )
      alternatives.set(task.topic, task);
  }
  const succeeded = new Set<string>();
  let fallback: string | undefined;
  while (pending.length || busy.size) {
    let index = -1;
    let best = Infinity;
    let wait = Infinity;
    if (busy.size < 3) {
      for (const [topic, alt] of alternatives) {
        if (succeeded.has(topic) || paused.has(host(alt))) continue;
        const active = [...busy.values()].find((b) => b.topic === topic);
        if (pending.some((j) => j.topic === topic && !paused.has(host(j)))) continue;
        const remaining = active ? active.start + hedgeMs - Date.now() : 0;
        if (remaining > 0) {
          wait = Math.min(wait, remaining);
          continue;
        }
        pending.push(alt);
        alternatives.delete(topic);
      }
      for (const [i, job] of pending.entries()) {
        if (busy.has(host(job)) || paused.has(host(job))) continue;
        const active = [...busy.values()].filter((b) => b.topic === job.topic);
        if (active.length > 1) continue;
        if (active.length) {
          const remaining = active[0]!.start + hedgeMs - Date.now();
          if (remaining > 0) {
            wait = Math.min(wait, remaining);
            continue;
          }
        }
        const rank = active.length
          ? jobs.length + 1
          : fallback === job.topic
            ? -1
            : (served.get(job.topic) ?? 0);
        if (rank < best) {
          best = rank;
          index = i;
        }
      }
    }
    if (index < 0) {
      if (!busy.size) break;
      const events = [...busy.values()].map((b) => b.done);
      let timer: ReturnType<typeof setTimeout> | undefined;
      if (Number.isFinite(wait))
        events.push(
          new Promise((resolve) => {
            timer = setTimeout(resolve, wait);
          }),
        );
      try {
        await Promise.race(events);
      } catch (err) {
        await Promise.allSettled([...busy.values()].map((b) => b.done));
        throw err;
      } finally {
        clearTimeout(timer);
      }
      continue;
    }
    const job = pending.splice(index, 1)[0]!;
    const site = host(job);
    served.set(job.topic, (served.get(job.topic) ?? 0) + 1);
    if (fallback === job.topic) fallback = undefined;
    const run = async () => {
      let result: R | Failure;
      try {
        result = await read(job);
        succeeded.add(job.topic);
      } catch (e) {
        const failure: Failure = { error: String(e) };
        if (e instanceof HttpError) {
          failure.status = e.status;
          failure.after = e.after;
          if ([401, 403, 429].includes(e.status) || e.after) paused.add(site);
        }
        result = failure;
        const alternate = alternatives.get(job.topic);
        if (
          alternate &&
          !succeeded.has(job.topic) &&
          !pending.some((j) => j.topic === job.topic && !paused.has(host(j)))
        ) {
          pending.push(alternate);
          alternatives.delete(job.topic);
        }
        const next = pending.findIndex(
          (j) => j.topic === job.topic && host(j) !== site && !paused.has(host(j)),
        );
        if (next >= 0) {
          fallback = job.topic;
          pending.unshift(...pending.splice(next, 1));
        }
      }
      save(job, result);
    };
    busy.set(site, {
      topic: job.topic,
      start: Date.now(),
      done: run().finally(() => {
        busy.delete(site);
      }),
    });
  }
}
