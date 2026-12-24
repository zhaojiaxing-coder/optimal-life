import type { CandidateRecord, SourceStatus } from '../domain/schemas.js';
import { readResponseTextWithLimit } from '../domain/http-body.js';
import {
  normalizeText,
  redactSecrets,
  sanitizeHttpUrl,
  stableId,
  stripHtmlToText,
} from '../domain/sanitize.js';

const SEARCH_TIMEOUT_MS = 8_000;
const MAX_SEARCH_RESPONSE_BYTES = 2 * 1024 * 1024;

export interface SearchProviderOptions {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  hnApiBase?: string;
  githubApiBase?: string;
  referenceDate?: string;
}

export interface SearchResult {
  candidates: CandidateRecord[];
  sourceResults: SourceStatus[];
}

interface HnHit {
  objectID?: string;
  title?: string;
  url?: string;
  story_text?: string;
  author?: string;
  created_at?: string;
  points?: number;
  num_comments?: number;
}

interface HnResponse {
  hits?: HnHit[];
}

interface GithubRepoItem {
  id?: number;
  full_name?: string;
  html_url?: string;
  description?: string;
  pushed_at?: string;
  created_at?: string;
  updated_at?: string;
  stargazers_count?: number;
  owner?: { login?: string };
  topics?: string[];
}

interface GithubSearchResponse {
  items?: GithubRepoItem[];
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs: number,
  fetchImpl: typeof fetch,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      redirect: 'error',
      signal: ac.signal,
      headers: {
        'User-Agent': 'AI-Radar/0.1 (local-personal-tech-radar)',
        Accept: 'application/json',
        ...extraHeaders,
      },
    });
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      throw new Error(`HTTP ${res.status}`);
    }
    const text = await readResponseTextWithLimit(res, MAX_SEARCH_RESPONSE_BYTES);
    return JSON.parse(text) as T;
  } finally {
    clearTimeout(timer);
  }
}

interface SearchProviderSpec<TResponse, TRawItem> {
  id: string;
  name: string;
  category: SourceStatus['category'];
  queries: string[];
  buildRequest: (query: string) => { url: string; headers?: Record<string, string> };
  extractItems: (data: TResponse) => TRawItem[];
  mapItem: (item: TRawItem) => CandidateRecord | undefined;
}

async function runSearchProvider<TResponse, TRawItem>(
  spec: SearchProviderSpec<TResponse, TRawItem>,
  timeoutMs: number,
  fetchImpl: typeof fetch,
): Promise<{ hits: CandidateRecord[]; status: SourceStatus }> {
  const started = Date.now();
  const urlsSeen = new Set<string>();
  const hits: CandidateRecord[] = [];
  const errors: string[] = [];

  for (const query of spec.queries) {
    try {
      const { url, headers } = spec.buildRequest(query);
      const data = await fetchJsonWithTimeout<TResponse>(url, timeoutMs, fetchImpl, headers);
      for (const raw of spec.extractItems(data)) {
        const candidate = spec.mapItem(raw);
        if (!candidate || urlsSeen.has(candidate.url)) continue;
        urlsSeen.add(candidate.url);
        hits.push(candidate);
      }
    } catch (error) {
      errors.push(redactSecrets(error instanceof Error ? error.message : String(error)));
    }
  }

  return {
    hits,
    status: {
      id: spec.id,
      name: spec.name,
      kind: 'search',
      category: spec.category,
      language: 'en',
      ok: errors.length === 0,
      fetchedCount: hits.length,
      durationMs: Date.now() - started,
      error:
        errors.length > 0
          ? normalizeText(
              hits.length > 0
                ? `部分检索失败（${errors[0]}），已保留已获取 ${hits.length} 条线索`
                : errors[0] ?? '检索失败',
              260,
            )
          : undefined,
    },
  };
}

export async function runActiveSearch(
  queries: string[],
  options: SearchProviderOptions = {},
): Promise<SearchResult> {
  const cleanQueries = queries
    .map((q) => normalizeText(q, 100))
    .filter((q) => q.length >= 2)
    .slice(0, 6);

  if (cleanQueries.length === 0) {
    return { candidates: [], sourceResults: [] };
  }

  const timeoutMs = options.timeoutMs ?? SEARCH_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? fetch;
  const hnBase = (options.hnApiBase ?? 'https://hn.algolia.com/api/v1').replace(/\/+$/, '');
  const ghBase = (options.githubApiBase ?? 'https://api.github.com').replace(/\/+$/, '');

  const refTime = options.referenceDate ? Date.parse(`${options.referenceDate}T00:00:00Z`) : Date.now();
  const windowDays = 14;
  const sinceSec = Math.floor((refTime - windowDays * 86_400_000) / 1000);
  const sinceDate = new Date(refTime - 30 * 86_400_000).toISOString().slice(0, 10);

  // Isolate errors per query so prior recovered hits are never lost.
  const hn = await runSearchProvider<HnResponse, HnHit>(
    {
      id: 'hn-algolia',
      name: 'Hacker News 主动搜索',
      category: 'community',
      queries: cleanQueries.slice(0, 4),
      buildRequest: (query) => ({
        url: `${hnBase}/search_by_date?query=${encodeURIComponent(
          query,
        )}&tags=story&numericFilters=created_at_i>${sinceSec}&hitsPerPage=6`,
      }),
      extractItems: (data) => data.hits ?? [],
      mapItem: (hit) => {
        const title = normalizeText(hit.title ?? '', 260);
        const fallbackDiscussion = hit.objectID
          ? `https://news.ycombinator.com/item?id=${hit.objectID}`
          : '';
        const url = sanitizeHttpUrl(hit.url || fallbackDiscussion);
        if (!title || !url) return undefined;

        const submittedAt =
          hit.created_at && Number.isFinite(Date.parse(hit.created_at))
            ? new Date(hit.created_at).toISOString()
            : undefined;
        const storyText = stripHtmlToText(hit.story_text ?? '', 450);
        const metaLine = `HN 讨论（${submittedAt ? submittedAt.slice(0, 10) + ' 提交，' : ''}${hit.points ?? 0} 赞 / ${hit.num_comments ?? 0} 评论）`;
        return {
          sourceId: stableId('hn', url),
          channelId: 'hn-algolia',
          channelName: 'Hacker News 主动搜索',
          originKind: 'search',
          sourceType: 'community',
          language: /[\u4e00-\u9fff]/.test(title) ? 'zh' : 'en',
          title,
          url,
          publisher: 'Hacker News',
          author: normalizeText(hit.author ?? 'hn_user', 80) || 'hn_user',
          publishedAt: url === fallbackDiscussion ? submittedAt : undefined,
          snippet: storyText ? `${metaLine}：${storyText}` : metaLine,
        };
      },
    },
    timeoutMs,
    fetchImpl,
  );

  const gh = await runSearchProvider<GithubSearchResponse, GithubRepoItem>(
    {
      id: 'github-search',
      name: 'GitHub 开源搜索',
      category: 'developer',
      queries: cleanQueries.slice(0, 2),
      buildRequest: (query) => ({
        url: `${ghBase}/search/repositories?q=${encodeURIComponent(
          `${query} pushed:>=${sinceDate}`,
        )}&sort=updated&order=desc&per_page=5`,
        headers: { Accept: 'application/vnd.github+json' },
      }),
      extractItems: (data) => data.items ?? [],
      mapItem: (repo) => {
        const fullName = normalizeText(repo.full_name ?? '', 180);
        const url = sanitizeHttpUrl(repo.html_url ?? '');
        if (!fullName || !url) return undefined;

        const publishedAt =
          repo.created_at && Number.isFinite(Date.parse(repo.created_at))
            ? new Date(repo.created_at).toISOString()
            : undefined;
        const updatedAt =
          repo.pushed_at && Number.isFinite(Date.parse(repo.pushed_at))
            ? new Date(repo.pushed_at).toISOString()
            : undefined;
        const desc = normalizeText(repo.description ?? '', 420);
        const stars = repo.stargazers_count ?? 0;
        const topics = (repo.topics ?? []).slice(0, 5).join(', ');
        return {
          sourceId: stableId('gh', url),
          channelId: 'github-search',
          channelName: 'GitHub 开源搜索',
          originKind: 'search',
          sourceType: 'developer',
          language: /[\u4e00-\u9fff]/.test(desc) ? 'zh' : 'en',
          title: fullName,
          url,
          publisher: 'GitHub',
          author: normalizeText(repo.owner?.login ?? fullName.split('/')[0] ?? 'github', 80),
          publishedAt,
          updatedAt,
          snippet: [
            desc || `GitHub 开源项目 ${fullName}`,
            `Stars: ${stars}`,
            topics ? `Topics: ${topics}` : '',
          ]
            .filter(Boolean)
            .join(' · '),
        };
      },
    },
    timeoutMs,
    fetchImpl,
  );

  return {
    candidates: [...hn.hits, ...gh.hits],
    sourceResults: [hn.status, gh.status],
  };
}
