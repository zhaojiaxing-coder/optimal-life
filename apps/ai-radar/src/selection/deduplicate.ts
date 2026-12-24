import { createHash } from 'node:crypto';
import type {
  CandidateRecord,
  SeenEvent,
  SourceRef,
  SourceRole,
} from '../domain/schemas.js';
import { normalizeText, sanitizeHttpUrl, stableId } from '../domain/sanitize.js';

export interface CandidateCluster {
  eventKey: string;
  canonicalTitle: string;
  canonicalUrl: string;
  releaseRepoKey?: string;
  versionFamily?: string;
  versionTags: string[];
  candidates: Array<{
    candidate: CandidateRecord;
    role: SourceRole;
  }>;
  sourceRefs: SourceRef[];
  distinctNonRepostPublishers: number;
  nonRepostCount: number;
  hasCounterexample: boolean;
  hasReproduction: boolean;
  hasOfficial: boolean;
  incrementalNote?: string;
  suppressDuplicate: boolean;
  contentHash: string;
}

// 同一批标题与历史标题的匹配标准不同。跨日误合并会直接隐藏新消息。
const TITLE_SIMILARITY = 0.5;
const VERSION_FAMILY_SIMILARITY = 0.34;
const HISTORY_SIMILARITY = 0.55;
const MIN_OVERLAP_TOKENS = 3;
const TITLE_OVERLAP = 0.75;

const COUNTEREXAMPLE_RE =
  /\b(fail(?:ed|ure|ing)?|doesn'?t work|broken|regression|pitfall|caveat|limitation|postmortem|flaw|worse)\b|踩坑|失败|失效|局限|翻车|误报|退步|反例/i;

const REPRODUCTION_RE =
  /\b(benchmark|reproduc|hands[- ]on|field report|evaluation|evals|tested|ablation|comparison)\b|实测|复现|评测|对比|对照/i;

const REPOST_PUBLISHER_RE =
  /\b(hacker news|hn|reddit|aggregator|digest|weekly|daily|roundup)\b|转载|汇总|周报|日报/i;

const REPOST_TITLE_RE = /^(?:repost|rt|fwd|转载|转发|转述)\s*[:：\-]/i;

const VERSION_RE = /\b(?:rust-)?v?(\d+)\.(\d+)(?:\.(\d+))?(-[a-z0-9.]+)?\b/i;

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'into',
  'your',
  'how',
  'why',
  'what',
  'new',
  'announcing',
  'introducing',
  'release',
  'update',
  'show',
  'hn',
  'ask',
  're',
  'via',
]);

export function canonicalizeUrl(raw: string): string {
  const clean = sanitizeHttpUrl(raw) ?? raw.trim();
  try {
    const parsed = new URL(clean);
    const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
    return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${pathname}${parsed.search}`;
  } catch {
    return clean;
  }
}

export function extractVersionInfo(text: string): {
  fullVersion?: string;
  majorMinorFamily?: string;
} {
  const match = text.match(VERSION_RE);
  if (!match) return {};
  const major = match[1];
  const minor = match[2];
  const patch = match[3];
  const prerelease = match[4] ? match[4].toLowerCase() : '';
  const fullVersion = `v${major}.${minor}${patch !== undefined ? `.${patch}` : ''}${prerelease}`;
  const majorMinorFamily = `v${major}.${minor}`;
  return { fullVersion, majorMinorFamily };
}

function parseVersionTag(tag: string): {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
} | undefined {
  const match = tag.trim().match(/^v?(\d+)\.(\d+)(?:\.(\d+))?(?:-([a-z0-9.]+))?$/i);
  if (!match) return undefined;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: match[3] !== undefined ? Number(match[3]) : 0,
    prerelease: match[4] ? match[4].toLowerCase().split('.') : [],
  };
}

export function compareVersionTags(a: string, b: string): number {
  const pa = parseVersionTag(a);
  const pb = parseVersionTag(b);
  if (!pa || !pb) {
    return a.localeCompare(b, 'en', { numeric: true });
  }
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;
  // SemVer: a prerelease version has lower precedence than a normal version (v2.1.10-rc.1 < v2.1.10).
  if (pa.prerelease.length === 0 && pb.prerelease.length === 0) return 0;
  if (pa.prerelease.length === 0) return 1;
  if (pb.prerelease.length === 0) return -1;
  const maxLen = Math.max(pa.prerelease.length, pb.prerelease.length);
  for (let i = 0; i < maxLen; i += 1) {
    const idA = pa.prerelease[i];
    const idB = pb.prerelease[i];
    if (idA === undefined) return -1;
    if (idB === undefined) return 1;
    const numA = /^\d+$/.test(idA);
    const numB = /^\d+$/.test(idB);
    if (numA && numB) {
      const diff = Number(idA) - Number(idB);
      if (diff !== 0) return diff;
    } else if (numA !== numB) {
      return numA ? -1 : 1;
    } else {
      const diff = idA.localeCompare(idB, 'en');
      if (diff !== 0) return diff;
    }
  }
  return 0;
}

function extractReleaseRepoKey(candidate: CandidateRecord): string | undefined {
  try {
    const parsed = new URL(candidate.url);
    if (parsed.hostname.toLowerCase() === 'github.com') {
      const m = parsed.pathname.match(/^\/([^/]+\/[^/]+)\/releases(?:\/tag\/|$)/i);
      if (m?.[1]) {
        return `github:${m[1].toLowerCase()}`;
      }
    }
  } catch {
    // ignore URL parse issues
  }
  if (candidate.channelId.endsWith('-releases') || candidate.channelId === 'codex' || candidate.channelId === 'claude') {
    const ver = extractVersionInfo(candidate.title);
    if (ver.fullVersion) {
      return `channel:${candidate.channelId}`;
    }
  }
  return undefined;
}

function isPureVersionTitle(title: string): boolean {
  const trimmed = title.trim();
  const withoutVersion = trimmed.replace(VERSION_RE, '').replace(/[\s\-_.:/()[\]]/g, '');
  return withoutVersion.length <= 4;
}

export function extractTopicTokens(title: string): string[] {
  const lowered = title
    .toLowerCase()
    .replace(/^(?:show hn|ask hn|repost|rt|fwd|转载|转发|转述|快讯)\s*[:：\-]?\s*/i, '')
    .replace(VERSION_RE, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ');

  const tokens = new Set<string>();
  for (const part of lowered.split(/\s+/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (/[\u4e00-\u9fff]/.test(trimmed)) {
      if (trimmed.length <= 2) {
        tokens.add(trimmed);
      } else {
        for (let i = 0; i <= trimmed.length - 2; i += 1) {
          tokens.add(trimmed.slice(i, i + 2));
        }
      }
    } else if (trimmed.length >= 2 && !STOP_WORDS.has(trimmed)) {
      tokens.add(trimmed);
    }
  }
  return Array.from(tokens);
}

function intersectionSize(setA: ReadonlySet<string>, setB: ReadonlySet<string>): number {
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection += 1;
  }
  return intersection;
}

function tokenOverlap(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  const minSize = Math.min(setA.size, setB.size);
  return minSize === 0 ? 0 : intersectionSize(setA, setB) / minSize;
}

export function tokenJaccard(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  const intersection = intersectionSize(setA, setB);
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function isOfficialReleaseItem(candidate: CandidateRecord): boolean {
  return (
    candidate.sourceType === 'official' &&
    (Boolean(extractReleaseRepoKey(candidate)) ||
      /\brelease\b|changelog|发布说明|更新日志/i.test(candidate.title))
  );
}

function classifyRole(candidate: CandidateRecord, isPrimaryInCluster: boolean): SourceRole {
  if (REPOST_TITLE_RE.test(candidate.title)) return 'repost';
  const text = `${candidate.title} ${candidate.snippet}`;
  const isOfficialRelease = isOfficialReleaseItem(candidate);

  // An official changelog mentioning "bug/failure fixes" is NOT an independent counterexample.
  if (!isOfficialRelease && candidate.sourceType !== 'official' && COUNTEREXAMPLE_RE.test(text)) {
    return 'counterexample';
  }
  if (!isOfficialRelease && candidate.sourceType !== 'official' && REPRODUCTION_RE.test(text) && !isPrimaryInCluster) {
    return 'reproduction';
  }
  if (
    !isPrimaryInCluster &&
    (REPOST_PUBLISHER_RE.test(candidate.publisher) ||
      candidate.originKind === 'search' ||
      candidate.sourceType === 'community')
  ) {
    return 'repost';
  }
  if (extractReleaseRepoKey(candidate) || /\brelease\b|v\d+\.\d+|changelog|更新日志|发布说明/i.test(candidate.title)) {
    return isPrimaryInCluster ? 'original' : 'release';
  }
  return isPrimaryInCluster ? 'original' : 'repost';
}

function pickPrimaryCandidate(candidates: CandidateRecord[]): CandidateRecord {
  const ranked = [...candidates].sort((a, b) => {
    const score = (c: CandidateRecord): number => {
      let s = 0;
      if (c.sourceType === 'official') s += 40;
      else if (c.sourceType === 'research') s += 30;
      else if (c.sourceType === 'developer') s += 20;
      if (c.originKind !== 'search') s += 10;
      if (!COUNTEREXAMPLE_RE.test(c.title)) s += 8;
      if (!REPOST_TITLE_RE.test(c.title) && !REPOST_PUBLISHER_RE.test(c.publisher)) s += 6;
      return s;
    };
    const diff = score(b) - score(a);
    if (diff !== 0) return diff;
    // Prefer newest release / earliest original when scores tie.
    return (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
  });
  return ranked[0]!;
}

function buildClusterKey(
  primary: CandidateRecord,
  versionFamily?: string,
  releaseRepoKey?: string,
): string {
  if (releaseRepoKey && versionFamily) {
    return stableId('evt', `${releaseRepoKey}:${versionFamily}`).slice(0, 80);
  }
  const tokens = extractTopicTokens(primary.title).slice(0, 6).sort().join('_');
  if (versionFamily && tokens) {
    return stableId('evt', `${tokens}:${versionFamily}`).slice(0, 80);
  }
  return stableId('evt', canonicalizeUrl(primary.url));
}

function computeContentHash(candidates: CandidateRecord[], versionTags: string[]): string {
  const basis = candidates
    .map((c) => `${canonicalizeUrl(c.url)}|${normalizeText(c.title, 140)}`)
    .sort()
    .concat(versionTags)
    .join('||');
  return createHash('sha256').update(basis).digest('hex').slice(0, 24);
}

export function clusterAndDeduplicateCandidates(
  candidates: CandidateRecord[],
  seenBeforeToday: SeenEvent[],
): CandidateCluster[] {
  // 旧记录可能包含原始链接。比较前统一规范化，展示仍使用来源原文链接。
  const history = seenBeforeToday.map(event => ({
    ...event,
    canonicalUrl: canonicalizeUrl(event.canonicalUrl),
    knownUrls: event.knownUrls.map(canonicalizeUrl),
  }));
  const byUrl = new Map<string, CandidateRecord>();
  for (const cand of candidates) {
    const key = canonicalizeUrl(cand.url);
    const existing = byUrl.get(key);
    if (!existing || (existing.originKind === 'search' && cand.originKind !== 'search') ||
      (existing.originKind === cand.originKind && cand.snippet.length > existing.snippet.length)) {
      byUrl.set(key, cand);
    }
  }

  const SOURCE_TYPE_RANK: Record<CandidateRecord['sourceType'], number> = {
    official: 0,
    research: 1,
    developer: 2,
    community: 3,
  };
  const uniqueCandidates = Array.from(byUrl.values()).sort((a, b) => {
    const typeDiff = SOURCE_TYPE_RANK[a.sourceType] - SOURCE_TYPE_RANK[b.sourceType];
    if (typeDiff !== 0) return typeDiff;
    const originDiff = (a.originKind === 'search' ? 1 : 0) - (b.originKind === 'search' ? 1 : 0);
    if (originDiff !== 0) return originDiff;
    return canonicalizeUrl(a.url).localeCompare(canonicalizeUrl(b.url));
  });
  const groups: Array<{
    items: CandidateRecord[];
    tokens: string[];
    itemTokens: string[][];
    versionFamily?: string;
    releaseRepoKey?: string;
    pureVersionRelease: boolean;
    urls: Set<string>;
  }> = [];

  for (const cand of uniqueCandidates) {
    const candTokens = extractTopicTokens(cand.title);
    const candVersion = extractVersionInfo(cand.title);
    const candUrl = canonicalizeUrl(cand.url);
    const candRepoKey = extractReleaseRepoKey(cand);
    const candPureVersion = Boolean(candRepoKey) && isPureVersionTitle(cand.title);

    let matchedGroup: (typeof groups)[number] | undefined;
    for (const group of groups) {
      if (group.urls.has(candUrl)) {
        matchedGroup = group;
        break;
      }

      // Merge consecutive releases from the same GitHub repository & minor version family (e.g. v2.1.43 + v2.1.44).
      if (
        candRepoKey &&
        group.releaseRepoKey === candRepoKey &&
        candVersion.majorMinorFamily &&
        group.versionFamily === candVersion.majorMinorFamily
      ) {
        matchedGroup = group;
        break;
      }

      // Also merge consecutive prerelease/alpha/patch pure-version releases from the same repo.
      if (candPureVersion && group.pureVersionRelease && group.releaseRepoKey === candRepoKey) {
        matchedGroup = group;
        break;
      }

      const sameVersionFamily =
        Boolean(group.versionFamily) &&
        Boolean(candVersion.majorMinorFamily) &&
        group.versionFamily === candVersion.majorMinorFamily;
      const matchesMember = group.itemTokens.some((memberTokens) => {
        const sim = tokenJaccard(memberTokens, candTokens);
        const overlap = tokenOverlap(memberTokens, candTokens);
        const minLen = Math.min(memberTokens.length, candTokens.length);
        return (
          (minLen >= MIN_OVERLAP_TOKENS && sim >= TITLE_SIMILARITY) ||
          (minLen >= MIN_OVERLAP_TOKENS && overlap >= TITLE_OVERLAP) ||
          (sameVersionFamily && minLen >= 2 && sim >= VERSION_FAMILY_SIMILARITY)
        );
      });
      if (matchesMember) {
        matchedGroup = group;
        break;
      }
    }

    if (matchedGroup) {
      matchedGroup.items.push(cand);
      matchedGroup.urls.add(candUrl);
      if (matchedGroup.itemTokens.length < 6) {
        matchedGroup.itemTokens.push(candTokens);
      }
      if (!matchedGroup.versionFamily && candVersion.majorMinorFamily) {
        matchedGroup.versionFamily = candVersion.majorMinorFamily;
      }
      if (!matchedGroup.releaseRepoKey && candRepoKey) {
        matchedGroup.releaseRepoKey = candRepoKey;
      }
      matchedGroup.pureVersionRelease = matchedGroup.pureVersionRelease || candPureVersion;
    } else {
      groups.push({
        items: [cand],
        tokens: candTokens,
        itemTokens: [candTokens],
        versionFamily: candVersion.majorMinorFamily,
        releaseRepoKey: candRepoKey,
        pureVersionRelease: candPureVersion,
        urls: new Set([candUrl]),
      });
    }
  }

  return groups.map((group) => {
    const primary = pickPrimaryCandidate(group.items);
    const versionTags = Array.from(
      new Set(
        group.items
          .filter((c) => !REPOST_TITLE_RE.test(c.title))
          .map((c) => extractVersionInfo(c.title).fullVersion)
          .filter((v): v is string => Boolean(v)),
      ),
    ).sort(compareVersionTags);

    const classified = group.items.map((cand) => {
      const isPrimary = cand.sourceId === primary.sourceId;
      const role = classifyRole(cand, isPrimary);
      return { candidate: cand, role };
    });

    const roleOrder: Record<SourceRole, number> = {
      original: 0,
      counterexample: 1,
      reproduction: 2,
      release: 3,
      repost: 4,
    };
    classified.sort((a, b) => roleOrder[a.role] - roleOrder[b.role]);

    const sourceRefs: SourceRef[] = classified.map(({ candidate, role }) => ({
      sourceId: candidate.sourceId,
      channelId: candidate.channelId,
      channelName: candidate.channelName,
      role,
      title: candidate.title,
      publisher: candidate.publisher,
      author: candidate.author,
      url: candidate.url,
      publishedAt: candidate.publishedAt,
      updatedAt: candidate.updatedAt,
      sourceType: candidate.sourceType,
      language: candidate.language,
      snippet: candidate.snippet,
    }));

    const eventKey = buildClusterKey(primary, group.versionFamily, group.releaseRepoKey);
    const canonicalUrl = canonicalizeUrl(primary.url);

    // Only non-repost sources count toward evidence & content hashing for cross-day novelty.
    const nonRepostCandidates = classified.filter((c) => c.role !== 'repost');
    const contentHash = computeContentHash(
      nonRepostCandidates.length > 0 ? nonRepostCandidates.map((c) => c.candidate) : group.items,
      versionTags,
    );

    const nonRepostPublishers = new Set(
      nonRepostCandidates.map((c) => {
        const repoKey = extractReleaseRepoKey(c.candidate);
        return repoKey ?? c.candidate.publisher.toLowerCase();
      }),
    );
    const distinctNonRepostPublishers = nonRepostPublishers.size;
    // Consecutive release notes from the same repository count as 1 origin source, not multiple independent pieces of evidence.
    const distinctNonRepostOrigins = new Set(
      nonRepostCandidates.map((c) => {
        const repoKey = extractReleaseRepoKey(c.candidate);
        return repoKey ?? c.candidate.sourceId;
      }),
    );
    const nonRepostCount = distinctNonRepostOrigins.size;

    const matchedSeen = findMatchingSeenEvent(
      {
        eventKey,
        canonicalTitle: primary.title,
        canonicalUrl,
        tokens: group.tokens,
      },
      history,
    );

    let suppressDuplicate = false;
    let incrementalNote: string | undefined;

    if (matchedSeen) {
      const newReports = nonRepostCandidates.filter(c =>
        !matchedSeen.knownUrls.includes(canonicalizeUrl(c.candidate.url)));
      const hasCounterexampleNow = newReports.some((c) => c.role === 'counterexample');
      const hasReproductionNow = newReports.some((c) => c.role === 'reproduction');
      const newerVersions = versionTags.filter(tag => !matchedSeen.versionTag ||
        compareVersionTags(tag, matchedSeen.versionTag) > 0);
      const hasNewVersion = newerVersions.length > 0;
      const hasNewIndependentEvidence = hasCounterexampleNow || hasReproductionNow;

      if (!hasNewVersion && !hasNewIndependentEvidence) {
        suppressDuplicate = true;
      } else {
        const reasons: string[] = [];
        if (hasNewVersion) reasons.push(`新增版本 ${newerVersions.join(' / ')}`);
        if (hasCounterexampleNow) reasons.push('出现独立反例或失败反馈');
        else if (hasReproductionNow || hasNewIndependentEvidence) reasons.push('补充了新的独立验证或更新');
        incrementalNote = `相比 ${matchedSeen.lastReportedDate} 报道的增量：${reasons.join('，') || '出现新进展'}。`;
      }
    }

    return {
      eventKey: matchedSeen ? matchedSeen.eventKey : eventKey,
      canonicalTitle: primary.title,
      canonicalUrl,
      releaseRepoKey: group.releaseRepoKey,
      versionFamily: group.versionFamily,
      versionTags,
      candidates: classified,
      sourceRefs,
      distinctNonRepostPublishers,
      nonRepostCount,
      hasCounterexample: classified.some((c) => c.role === 'counterexample'),
      hasReproduction: classified.some((c) => c.role === 'reproduction'),
      hasOfficial: classified.some((c) => c.candidate.sourceType === 'official'),
      incrementalNote,
      suppressDuplicate,
      contentHash,
    };
  });
}

function findMatchingSeenEvent(
  target: {
    eventKey: string;
    canonicalTitle: string;
    canonicalUrl: string;
    tokens: string[];
  },
  seenEvents: SeenEvent[],
): SeenEvent | undefined {
  for (const seen of seenEvents) {
    if (seen.eventKey === target.eventKey) return seen;
    if (seen.canonicalUrl === target.canonicalUrl || seen.knownUrls.includes(target.canonicalUrl)) {
      return seen;
    }
    const seenTokens = extractTopicTokens(seen.canonicalTitle);
    const minLen = Math.min(target.tokens.length, seenTokens.length);
    if (minLen >= MIN_OVERLAP_TOKENS && tokenJaccard(target.tokens, seenTokens) >= HISTORY_SIMILARITY) {
      return seen;
    }
  }
  return undefined;
}
