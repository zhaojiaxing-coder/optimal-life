import { feedback } from './preferences';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { jobs, topics } from './catalog';
import { channels } from './channels';
import { discover, matchLink, prioritize, type Link } from './discovery';
import { rankedArticles } from './ranking';
import { reader } from './reader';
import { atomicWriteFile, atomicWriteJson, withFileLock } from './storage-utils';
import {
  collect,
  createReader,
  hash,
  host,
  readUrl,
  unique,
  needsReview,
  retryAtFromHeader,
  type Job,
  type Article,
  type Failure,
  type Validators,
} from './service';

interface Status {
  checkedAt: string;
  failure?: Failure;
  retryAt?: number;
  validators?: Validators;
}
type Page = Status & { article?: Article };
type Source = Status & { items: Link[] };
type Options = { offline?: boolean; refresh?: boolean; more?: boolean; topic?: string; limit?: number };
const hour = 3_600_000;

function failureState(failure: Failure): Status {
  const now = Date.now();
  return {
    checkedAt: new Date(now).toISOString(),
    failure,
    retryAt: retryAtFromHeader(failure.after, now, hour),
  };
}

export async function sync(
  dir: string,
  { offline, refresh, more, topic, limit = topic ? 3 : 18 }: Options = {},
) {
  if (topic !== undefined && !Object.hasOwn(topics, topic)) throw new Error('未知方向 ' + topic);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return withFileLock(join(dir, '.sync.lock'), async () => {
  function write(name: string, data: unknown) {
    const dest = join(dir, name);
    if (typeof data === 'string') atomicWriteFile(dest, data);
    else atomicWriteJson(dest, data);
  }
  function load<T>(name: string): T | undefined {
    const file = join(dir, name);
    if (!existsSync(file)) return undefined;
    try {
      return JSON.parse(readFileSync(file, 'utf8')) as T;
    } catch (error) {
      console.warn('采编缓存 JSON 损坏，已忽略', name, error instanceof Error ? error.message : String(error));
      return undefined;
    }
  }
  const now = Date.now();
  const retry = load<Record<string, number>>('screening/retry.json') ?? {};
  const paused = new Set(Object.keys(retry).filter((site) => retry[site]! > now));
  function observe(url: string, state?: Status) {
    if (
      state?.retryAt &&
      state.retryAt > now &&
      (state.failure?.after || [401, 403, 429].includes(state.failure?.status ?? 0))
    )
      paused.add(host({ url }));
  }
  const pages = new Map<string, Page>();
  const sources = new Map<string, Source>();
  const pool = new Map<string, Job>();
  function register(job: Job) {
    if (pool.has(job.url)) return;
    pool.set(job.url, job);
    const page = load<Page>(hash(job.url) + '.json');
    if (page) pages.set(job.url, page);
    observe(job.url, page);
  }
  jobs.forEach(register);
  const sourceFile = (url: string) => 'channel-' + hash(url) + '.json';
  function ingest() {
    for (const channel of channels) {
      const state = sources.get(channel.url);
      for (const item of state?.items ?? []) {
        const job = matchLink(channel, item);
        if (job) register(job);
      }
    }
  }
  for (const channel of channels) {
    const state = load<Source>(sourceFile(channel.url));
    if (state) sources.set(channel.url, state);
    observe(channel.url, state);
  }
  ingest();
  function inventory() {
    return unique(
      [...pool.values()].flatMap((job) => {
        const state = pages.get(job.url);
        if (!state?.article) return [];
        return [{ ...state.article, guide: job.guide, topic: job.topic, stale: !!state.failure }];
      }),
    );
  }
  const previous = inventory();
  const stats = {
    channels: 0,
    channelFailures: 0,
    scanned: 0,
    matched: 0,
    repeated: 0,
    attempted: 0,
    unchanged: 0,
    failed: 0,
  };
  const due = channels
    .filter((channel) => {
      if (topic && !channel.rules.some(([key]) => key === topic)) return false;
      const state = sources.get(channel.url);
      if (offline || (state?.retryAt && state.retryAt > now)) return false;
      return refresh || !state || state.failure || now - Date.parse(state.checkedAt) >= 6 * hour;
    })
    .map((channel) => ({ ...channel, topic: channel.url }));
  await collect(
    due,
    async (channel) => {
      stats.channels++;
      const prev = sources.get(channel.url);
      const page = await readUrl(channel.url, prev?.validators);
      const checkedAt = new Date().toISOString();
      if (!page && prev) {
        stats.unchanged++;
        return { checkedAt, items: prev.items, validators: prev.validators };
      }
      if (!page) throw new Error('缺少订阅缓存');
      const { items, scanned, repeated } = discover(channel, page.text);
      stats.scanned += scanned;
      stats.repeated += repeated;
      stats.matched += items.length;
      const urls = new Set(items.map((item) => item.url));
      // Keep older entries when the feed rotates. Store only metadata, never feed bodies.
      const older = (prev?.items ?? []).filter((item) => !urls.has(item.url));
      return { checkedAt, items: [...items, ...older], validators: page.validators };
    },
    (channel, result) => {
      const state: Source =
        'error' in result ? { items: [], ...sources.get(channel.url), ...failureState(result) } : result;
      sources.set(channel.url, state);
      write(sourceFile(channel.url), state);
      if (state.failure) {
        stats.channelFailures++;
        console.log('渠道', channel.publisher, state.failure.error);
      }
    },
    { paused },
  );
  ingest();
  const candidates = [...pool.values()].filter((job) => {
    if (topic && job.topic !== topic) return false;
    if (offline || paused.has(host(job))) return false;
    const state = pages.get(job.url);
    if (state?.retryAt && state.retryAt > now) return false;
    if (refresh) return true;
    if (state?.failure && [401, 403, 404, 410].includes(state.failure.status ?? 0)) return false;
    if (state?.article && !state.failure)
      return !!job.format && !state.article.body && now - Date.parse(state.checkedAt) >= 24 * hour;
    return !job.discovery || more || !!topic || !!state || stats.channels > 0;
  });
  const discovery = candidates.filter((job) => job.discovery && !pages.get(job.url)?.article);
  const queuedDiscovery = new Set(discovery);
  const queue = candidates.filter((job) => !queuedDiscovery.has(job));
  const batch = prioritize(
    discovery,
    previous.filter((a) => !a.stale),
    limit,
  );
  const reserve = discovery.filter((job) => !batch.includes(job));
  const read = createReader();
  await collect(
    [...batch, ...queue],
    async (job) => {
      stats.attempted++;
      return read(job, pages.get(job.url));
    },
    (job, result) => {
      let state: Page;
      if ('error' in result) {
        stats.failed++;
        state = { ...pages.get(job.url), ...failureState(result) };
      } else {
        if (result.unchanged) stats.unchanged++;
        state = {
          article: result.article,
          validators: result.validators,
          checkedAt: new Date().toISOString(),
        };
      }
      pages.set(job.url, state);
      write(hash(job.url) + '.json', state);
      console.log(job.topic, job.publisher, state.failure?.error || state.article?.title);
    },
    { paused, reserve },
  );
  const articles = inventory();
  const additions = articles.filter(
    (a) => !previous.some((old) => old.digest === a.digest || old.url === a.url),
  );
  const failures = [...pages].flatMap(([url, state]) =>
    state.failure
      ? [
          {
            url,
            topic: pool.get(url)!.topic,
            checkedAt: state.checkedAt,
            ...state.failure,
            cached: !!state.article,
          },
        ]
      : [],
  );
  const coverage = Object.keys(topics).map((topic) => {
    const group = articles.filter((a) => a.topic === topic);
    return {
      topic,
      count: group.length,
      offline: group.filter((a) => a.body).length,
      hosts: new Set(group.map(host)).size,
    };
  });
  const report = {
    topics: coverage.length,
    missing: coverage.filter((c) => !c.count).map((c) => c.topic),
    distinct: articles.length,
    offline: articles.filter((a) => a.body).length,
    hosts: new Set(articles.map(host)).size,
  };
  const summary = {
    ...stats,
    added: additions.length,
    discovered: additions.filter((a) => a.discovery).length,
    addedOffline: additions.filter((a) => a.body).length,
    duplicatePages: [...pages.values()].filter((p) => p.article).length - articles.length,
    ordinaryOffline: additions.filter((a) => a.body && !needsReview(a.topic)).length,
    reviewOffline: additions.filter((a) => a.body && needsReview(a.topic)).length,
    addedTopics: new Set(additions.map((a) => a.topic)).size,
    pending: [...pool.values()].filter((j) => j.discovery && !pages.has(j.url)).length,
  };
  type Batch = { at: string; urls: string[] };
  const history = load<{ lastBatch?: Batch; recent?: Batch[] }>('index.json');
  const recent = history?.recent ?? (history?.lastBatch ? [history.lastBatch] : []);
  if (additions.length) {
    const batch = { at: new Date().toISOString(), ...summary, urls: additions.map((a) => a.url) };
    recent.unshift(batch);
  }
  recent.splice(4);
  const lastBatch = recent[0];
  let ranking: unknown;
  try {
    ranking = load('ranking.json');
  } catch {
    console.warn('初审记录不可读，书架按来源展示');
  }
  const historyVotes = feedback(dir);
  const rankedAt = Date.now();
  write(
    'index.html',
    reader(
      articles,
      Object.keys(topics),
      recent.flatMap((batch) => batch.urls),
      rankedArticles(articles, ranking, historyVotes, rankedAt),
      { history: historyVotes, now: rankedAt },
    ),
  );
  write('index.json', {
    ...report,
    coverage,
    failures,
    lastBatch,
    recent,
    channels: [...sources].map(([url, s]) => ({
      url,
      checkedAt: s.checkedAt,
      known: s.items.length,
      failure: s.failure,
    })),
    articles: articles.map(({ body, notice, ...meta }) => ({
      ...meta,
      offline: !!body,
      file: hash(meta.url) + '.json',
    })),
  });
  return { coverage, report, summary, failures, articles, paused };
  });
}
