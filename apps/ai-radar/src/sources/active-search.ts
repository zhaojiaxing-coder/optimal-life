import type { CandidateRecord, SourceStatus } from '../domain/schemas.js';
import {
  normalizeText,
  redactSecrets,
  sanitizeHttpUrl,
  stableId,
  stripHtmlToText,
} from '../domain/sanitize.js';

const SEARCH_TIMEOUT_MS = 8_000;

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
      signal: ac.signal,
      headers: {
        'User-Agent': 'AI-Radar/0.1 (local-personal-tech-radar)',
        Accept: 'application/json',
        ...extraHeaders,
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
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

  const candidates: CandidateRecord[] = [];
  const sourceResults: SourceStatus[] = [];

  // 1. Hacker News Algolia Search: isolate errors per query so prior recovered hits are never lost.
  const hnStart = Date.now();
  const hnUrlsSeen = new Set<string>();
  const hnHits: CandidateRecord[] = [];
  const hnErrors: string[] = [];
  const hnQueries = cleanQueries.slice(0, 4);

  for (const query of hnQueries) {
    try {
      const endpoint = `${hnBase}/search_by_date?query=${encodeURIComponent(
        query,
      )}&tags=story&numericFilters=created_at_i>${sinceSec}&hitsPerPage=6`;
      const data = await fetchJsonWithTimeout<HnResponse>(endpoint, timeoutMs, fetchImpl);
      for (const hit of data.hits ?? []) {
        const title = normalizeText(hit.title ?? '', 260);
        const fallbackDiscussion = hit.objectID
          ? `https://news.ycombinator.com/item?id=${hit.objectID}`
          : '';
        const url = sanitizeHttpUrl(hit.url || fallbackDiscussion);
        if (!title || !url || hnUrlsSeen.has(url)) continue;
        hnUrlsSeen.add(url);

        const submittedAt =
          hit.created_at && Number.isFinite(Date.parse(hit.created_at))
            ? new Date(hit.created_at).toISOString()
            : undefined;
        const storyText = stripHtmlToText(hit.story_text ?? '', 450);
        const metaLine = `HN 讨论（${submittedAt ? submittedAt.slice(0, 10) + ' 提交，' : ''}${hit.points ?? 0} 赞 / ${hit.num_comments ?? 0} 评论）`;
        const snippet = storyText ? `${metaLine}：${storyText}` : metaLine;

        hnHits.push({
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
          snippet,
          engagementScore: (hit.points ?? 0) + (hit.num_comments ?? 0) * 2,
          searchQuery: query,
        });
      }
    } catch (error) {
      hnErrors.push(redactSecrets(error instanceof Error ? error.message : String(error)));
    }
  }

  candidates.push(...hnHits);
  sourceResults.push({
    id: 'hn-algolia',
    name: 'Hacker News 主动搜索',
    kind: 'search',
    category: 'community',
    language: 'en',
    ok: hnErrors.length === 0,
    fetchedCount: hnHits.length,
    durationMs: Date.now() - hnStart,
    error:
      hnErrors.length > 0
        ? normalizeText(
            hnHits.length > 0
              ? `部分检索失败（${hnErrors[0]}），已保留已获取 ${hnHits.length} 条线索`
              : hnErrors[0] ?? '检索失败',
            260,
          )
        : undefined,
  });

  // 2. GitHub Repository Search: isolate errors per query as well.
  const ghStart = Date.now();
  const ghUrlsSeen = new Set<string>();
  const ghHits: CandidateRecord[] = [];
  const ghErrors: string[] = [];
  const ghQueries = cleanQueries.slice(0, 2);

  for (const query of ghQueries) {
    try {
      const ghQuery = `${query} pushed:>=${sinceDate}`;
      const endpoint = `${ghBase}/search/repositories?q=${encodeURIComponent(
        ghQuery,
      )}&sort=updated&order=desc&per_page=5`;
      const data = await fetchJsonWithTimeout<GithubSearchResponse>(endpoint, timeoutMs, fetchImpl, {
        Accept: 'application/vnd.github+json',
      });
      for (const repo of data.items ?? []) {
        const fullName = normalizeText(repo.full_name ?? '', 180);
        const url = sanitizeHttpUrl(repo.html_url ?? '');
        if (!fullName || !url || ghUrlsSeen.has(url)) continue;
        ghUrlsSeen.add(url);

        const publishedAt = repo.created_at && Number.isFinite(Date.parse(repo.created_at))
          ? new Date(repo.created_at).toISOString() : undefined;
        const updatedAt =
          repo.pushed_at && Number.isFinite(Date.parse(repo.pushed_at))
            ? new Date(repo.pushed_at).toISOString()
            : undefined;
        const desc = normalizeText(repo.description ?? '', 420);
        const stars = repo.stargazers_count ?? 0;
        const topics = (repo.topics ?? []).slice(0, 5).join(', ');
        const snippet = [
          desc || `GitHub 开源项目 ${fullName}`,
          `Stars: ${stars}`,
          topics ? `Topics: ${topics}` : '',
        ]
          .filter(Boolean)
          .join(' · ');

        ghHits.push({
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
          snippet,
          engagementScore: stars,
          searchQuery: query,
        });
      }
    } catch (error) {
      ghErrors.push(redactSecrets(error instanceof Error ? error.message : String(error)));
    }
  }

  candidates.push(...ghHits);
  sourceResults.push({
    id: 'github-search',
    name: 'GitHub 开源搜索',
    kind: 'search',
    category: 'developer',
    language: 'en',
    ok: ghErrors.length === 0,
    fetchedCount: ghHits.length,
    durationMs: Date.now() - ghStart,
    error:
      ghErrors.length > 0
        ? normalizeText(
            ghHits.length > 0
              ? `部分检索失败（${ghErrors[0]}），已保留已获取 ${ghHits.length} 条线索`
              : ghErrors[0] ?? '检索失败',
            260,
          )
        : undefined,
  });

  return { candidates, sourceResults };
}
