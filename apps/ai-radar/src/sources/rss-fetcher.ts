import type { SubscriptionSource } from './subscriptions.js';
import type { CandidateRecord, SourceStatus } from '../domain/schemas.js';
import { redactSecrets } from '../domain/sanitize.js';
import { parseFeedXml } from './feed-parser.js';

export interface RssFetchOptions {
  timeoutMs?: number;
  concurrency?: number;
  fetchImpl?: typeof fetch;
}

export interface RssFetchResult {
  candidates: CandidateRecord[];
  sourceResults: SourceStatus[];
}

const FEED_TIMEOUT_MS = 12_000;
const MAX_PARALLEL_FEEDS = 6;
const MAX_FEED_BYTES = 2 * 1024 * 1024;

async function fetchSingleSubscription(
  source: SubscriptionSource,
  timeoutMs: number,
  fetchImpl: typeof fetch,
  retry = true,
): Promise<{ candidates: CandidateRecord[]; status: SourceStatus }> {
  const started = Date.now();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);

  let transient = true;
  try {
    const res = await fetchImpl(source.url, {
      method: 'GET',
      signal: ac.signal,
      headers: {
        'User-Agent': 'AI-Radar/0.1 (local-personal-tech-radar)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5',
      },
    });
    if (!res.ok) {
      transient = [408, 502, 503, 504].includes(res.status) && !res.headers.has('retry-after');
      await res.body?.cancel();
      throw new Error(`HTTP ${res.status}`);
    }
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    for await (const chunk of res.body ?? []) {
      bytes += chunk.byteLength;
      if (bytes > MAX_FEED_BYTES) {
        transient = false;
        throw new Error('订阅内容超过 2 MB');
      }
      chunks.push(chunk);
    }
    transient = false;
    const text = Buffer.concat(chunks).toString('utf8');
    const candidates = parseFeedXml(text, source);
    return {
      candidates,
      status: {
        id: source.id,
        name: source.name,
        kind: source.kind,
        category: source.category,
        language: source.language,
        ok: true,
        fetchedCount: candidates.length,
        durationMs: Date.now() - started,
      },
    };
  } catch (error) {
    if (retry && transient) {
      clearTimeout(timer);
      const result = await fetchSingleSubscription(source, timeoutMs, fetchImpl, false);
      result.status.durationMs = Date.now() - started;
      return result;
    }
    const rawMsg = ac.signal.aborted ? `请求超时（${timeoutMs / 1000} 秒，已重试）`
      : error instanceof TypeError && error.message === 'fetch failed' ? '网络连接失败，已重试'
      : error instanceof Error ? error.message : String(error);
    return {
      candidates: [],
      status: {
        id: source.id,
        name: source.name,
        kind: source.kind,
        category: source.category,
        language: source.language,
        ok: false,
        fetchedCount: 0,
        durationMs: Date.now() - started,
        error: redactSecrets(rawMsg).slice(0, 260),
      },
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchAllSubscriptions(
  sources: SubscriptionSource[],
  options: RssFetchOptions = {},
): Promise<RssFetchResult> {
  const timeoutMs = options.timeoutMs ?? FEED_TIMEOUT_MS;
  const concurrency = Math.max(1, options.concurrency ?? MAX_PARALLEL_FEEDS);
  const fetchImpl = options.fetchImpl ?? fetch;

  const pending = sources.entries();
  const results: Awaited<ReturnType<typeof fetchSingleSubscription>>[] = [];
  async function worker() {
    for (const [index, source] of pending) {
      results[index] = await fetchSingleSubscription(source, timeoutMs, fetchImpl);
    }
  }
  await Promise.all(Array.from({ length: Math.min(sources.length, concurrency) }, worker));
  return {
    candidates: results.flatMap(result => result.candidates),
    sourceResults: results.map(result => result.status),
  };
}
