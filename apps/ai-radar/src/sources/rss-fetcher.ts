import type { SubscriptionSource } from './subscriptions.js';
import type { CandidateRecord, SourceStatus } from '../domain/schemas.js';
import {
  isRedirectFailure,
  readResponseTextWithLimit,
  ResponseTooLargeError,
} from '../domain/http-body.js';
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

function describeFetchError(error: unknown, aborted: boolean, timeoutMs: number): string {
  if (aborted) return `请求超时（${timeoutMs / 1000} 秒，已重试）`;
  if (isRedirectFailure(error)) return '订阅源返回重定向，已拒绝跟随';
  if (error instanceof TypeError) {
    const cause = error.cause;
    if (cause instanceof Error && cause.message) {
      return `网络连接失败（${cause.message}）`;
    }
    return error.message ? `网络请求失败（${error.message}）` : '网络连接失败';
  }
  return error instanceof Error ? error.message : String(error);
}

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
      redirect: 'error',
      signal: ac.signal,
      headers: {
        'User-Agent': 'AI-Radar/0.1 (local-personal-tech-radar)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5',
      },
    });
    if (!res.ok) {
      transient = [408, 502, 503, 504].includes(res.status) && !res.headers.has('retry-after');
      await res.body?.cancel().catch(() => undefined);
      throw new Error(`HTTP ${res.status}`);
    }
    let text: string;
    try {
      text = await readResponseTextWithLimit(res, MAX_FEED_BYTES);
    } catch (err) {
      if (err instanceof ResponseTooLargeError) {
        transient = false;
        throw new Error('订阅内容超过 2 MB');
      }
      throw err;
    }
    transient = false;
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
    if (isRedirectFailure(error)) {
      transient = false;
    }
    if (retry && transient) {
      clearTimeout(timer);
      const result = await fetchSingleSubscription(source, timeoutMs, fetchImpl, false);
      result.status.durationMs = Date.now() - started;
      return result;
    }
    const rawMsg = describeFetchError(error, ac.signal.aborted, timeoutMs);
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
