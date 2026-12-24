import type { CandidateCluster } from './deduplicate.js';
import type { EvidenceLevel, RadarCategory, Verdict } from '../domain/schemas.js';

import {
  AI_TECH_SIGNAL_RE, CODING_WORKFLOW_KEYWORDS, CONCEPT_RE,
  HYPE_PENALTY_RE, PRERELEASE_RE, MAX_DAILY_ITEMS, MIN_SELECTION_SCORE,
  selectionPolicy as policy,
} from './policy.js';

export interface ScoredCluster {
  cluster: CandidateCluster;
  score: number;
  category: RadarCategory;
  evidenceLevel: EvidenceLevel;
  defaultVerdict: Verdict;
  matchedWorkflowFocus: string[];
}

const MILLISECONDS_PER_DAY = 86_400_000;
const { bonus, penalty, freshness } = policy;

function detectCategory(text: string, cluster: CandidateCluster): RadarCategory {
  if (CODING_WORKFLOW_KEYWORDS.some((kw) => kw.pattern.test(text))) {
    if (cluster.versionTags.length > 0 || /\brelease|changelog|v\d+\.\d+\b/i.test(text)) {
      return 'tool_update';
    }
    return 'ai_coding';
  }
  if (CONCEPT_RE.test(text)) return 'concept';
  if (cluster.candidates.some((c) => c.candidate.sourceType === 'research')) return 'research';
  return 'product';
}

function detectEvidenceLevel(cluster: CandidateCluster): EvidenceLevel {
  // Reposts never count toward independent verification.
  if (
    cluster.distinctNonRepostPublishers >= policy.independentPublishers &&
    (cluster.hasReproduction || cluster.hasCounterexample)
  ) {
    return 'independent_verified';
  }
  if (cluster.hasOfficial) {
    return 'official_demo_only';
  }
  return 'community_claim';
}

function detectDefaultVerdict(
  score: number,
  evidenceLevel: EvidenceLevel,
  matchedWorkflowFocus: string[],
  cluster: CandidateCluster,
): Verdict {
  if (HYPE_PENALTY_RE.test(cluster.canonicalTitle)) return 'skip';
  if (!cluster.hasCounterexample && matchedWorkflowFocus.length >= 1 && evidenceLevel === 'independent_verified' && score >= policy.minimumTrialScore) {
    return 'try';
  }
  // 进入判断前已通过最低分筛选。没有独立证据时只建议观察。
  return 'watch';
}

function freshnessScore(cluster: CandidateCluster, now: Date): number {
  // Only grant recency bonus if a real verified timestamp is present; never fabricate freshness for undated items.
  const timestamps = cluster.sourceRefs
    .map((s) => s.updatedAt ?? s.publishedAt)
    .filter((v): v is string => Boolean(v))
    .map((v) => Date.parse(v))
    .filter((ts) => Number.isFinite(ts));

  if (timestamps.length === 0) return -penalty.undated;

  const latestTs = Math.max(...timestamps);
  const ageDays = (now.getTime() - latestTs) / MILLISECONDS_PER_DAY;
  // Reject implausibly distant future timestamps from earning recency bonuses.
  if (ageDays < -0.5) return -penalty.undated;
  if (ageDays <= freshness.recentDays) return freshness.recentBonus;
  if (ageDays <= freshness.lastWeekDays) return freshness.lastWeekBonus;
  if (ageDays > freshness.staleDays) return -freshness.stalePenalty;
  return 0;
}

export function scoreAndFilterClusters(
  clusters: CandidateCluster[],
  now: Date = new Date(),
  limit = MAX_DAILY_ITEMS,
): ScoredCluster[] {
  const scored: ScoredCluster[] = [];

  for (const cluster of clusters) {
    if (cluster.suppressDuplicate) continue;

    const combinedText = cluster.candidates
      .filter(c => c.role !== 'repost' && c.role !== 'release')
      .map((c) => `${c.candidate.title} ${c.candidate.snippet}`)
      .join(' ');

    if (!AI_TECH_SIGNAL_RE.test(combinedText) && !cluster.releaseRepoKey) {
      continue;
    }

    let score: number = policy.baseScore;
    const matchedWorkflowFocus: string[] = [];

    for (const kw of CODING_WORKFLOW_KEYWORDS) {
      if (kw.pattern.test(combinedText)) {
        score += kw.weight;
        matchedWorkflowFocus.push(kw.label);
      }
    }

    if (cluster.hasOfficial) score += bonus.official;
    if (matchedWorkflowFocus.length && !cluster.releaseRepoKey &&
        cluster.candidates.some(c => c.role !== 'repost' && c.candidate.originKind !== 'search')) {
      score += bonus.workflowPractice;
    }
    if (cluster.hasCounterexample) score += bonus.counterexample;
    if (cluster.hasReproduction) score += bonus.reproduction;
    if (cluster.distinctNonRepostPublishers >= policy.independentPublishers) score += bonus.independentSources;
    if (cluster.versionTags.length > 0) score += bonus.version;
    if (cluster.incrementalNote) score += bonus.newEvidence;

    if (PRERELEASE_RE.test(cluster.canonicalTitle) && cluster.distinctNonRepostPublishers < policy.independentPublishers) {
      score -= penalty.preview;
    }

    if (HYPE_PENALTY_RE.test(combinedText) && matchedWorkflowFocus.length === 0) {
      score -= penalty.hype;
    }

    score += freshnessScore(cluster, now);

    if (score < MIN_SELECTION_SCORE) {
      continue;
    }

    const category = detectCategory(combinedText, cluster);
    const evidenceLevel = detectEvidenceLevel(cluster);
    const defaultVerdict = detectDefaultVerdict(score, evidenceLevel, matchedWorkflowFocus, cluster);

    scored.push({
      cluster,
      score,
      category,
      evidenceLevel,
      defaultVerdict,
      matchedWorkflowFocus,
    });
  }

  return selectDiverseTopics(scored, limit);
}

function selectDiverseTopics(scored: ScoredCluster[], limit: number): ScoredCluster[] {
  // Enforce per-channel & per-release-repo diversity so a single noisy changelog feed cannot monopolize slots.
  const sorted = scored.sort((a, b) => b.score - a.score);
  const selected: ScoredCluster[] = [];
  const channelCounts = new Map<string, number>();
  const releaseRepoCounts = new Map<string, number>();

  for (const item of sorted) {
    const primaryChannel = item.cluster.sourceRefs[0]?.channelId ?? 'unknown';
    const repoKey = item.cluster.releaseRepoKey;
    if (repoKey && (releaseRepoCounts.get(repoKey) ?? 0) >= policy.maxPerRepository) {
      continue;
    }
    const maxPerChannel = repoKey ? policy.maxPerReleaseChannel : policy.maxPerChannel;
    if ((channelCounts.get(primaryChannel) ?? 0) >= maxPerChannel) {
      continue;
    }
    selected.push(item);
    channelCounts.set(primaryChannel, (channelCounts.get(primaryChannel) ?? 0) + 1);
    if (repoKey) {
      releaseRepoCounts.set(repoKey, (releaseRepoCounts.get(repoKey) ?? 0) + 1);
    }
    if (selected.length >= limit) break;
  }

  return selected;
}
