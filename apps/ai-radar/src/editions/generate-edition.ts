import { randomUUID } from 'node:crypto';
import type { JsonLlmClient } from '../ai/openai-client.js';
import { planActiveSearchQueries } from '../sources/plan-search.js';
import { curateScoredClusters } from '../selection/curate.js';
import { DEFAULT_SUBSCRIPTIONS, type SubscriptionSource } from '../sources/subscriptions.js';
import { canonicalizeUrl, clusterAndDeduplicateCandidates } from '../selection/deduplicate.js';
import { MAX_DAILY_ITEMS, selectionPolicy } from '../selection/policy.js';
import { scoreAndFilterClusters } from '../selection/score.js';
import { formatLocalDate, normalizeText, redactSecrets } from '../domain/sanitize.js';
import {
  DateStringSchema,
  type CandidateRecord,
  type Edition,
  type RunStatus,
  type SeenEvent,
  type SourceStatus,
} from '../domain/schemas.js';
import { runActiveSearch } from '../sources/active-search.js';
import { fetchAllSubscriptions } from '../sources/rss-fetcher.js';
import { commitEdition } from '../storage/edition-commit.js';
import type { RadarStore } from '../storage/store.js';

export interface FetchSourcesOutput {
  candidates: CandidateRecord[];
  sourceResults: SourceStatus[];
  searchQueries: string[];
}

export interface CoordinatorOptions {
  store: RadarStore;
  llm?: JsonLlmClient;
  sources?: SubscriptionSource[];
  fetchImpl?: typeof fetch;
  sourceTimeoutMs?: number;
  fetchSources?: (ctx: {
    date: string;
    llm?: JsonLlmClient;
  }) => Promise<FetchSourcesOutput>;
}

export interface TriggerRunOptions {
  date?: string;
  trigger: 'startup' | 'scheduled' | 'manual' | 'cli';
  mode?: 'auto' | 'rules_only' | 'offline';
}

export type TriggerRunResult =
  | { accepted: true; run: RunStatus; edition?: Edition }
  | { accepted: false; run: RunStatus; reason: string };

export class GenerationCoordinator {
  private readonly store: RadarStore;
  private readonly llm?: JsonLlmClient;
  private readonly sources: SubscriptionSource[];
  private readonly fetchImpl?: typeof fetch;
  private readonly sourceTimeoutMs?: number;
  private readonly fetchSourcesOverride?: CoordinatorOptions['fetchSources'];

  private activeRun: RunStatus | undefined;
  private activePromise: Promise<TriggerRunResult> | undefined;

  constructor(options: CoordinatorOptions) {
    this.store = options.store;
    this.llm = options.llm;
    this.sources = options.sources ?? DEFAULT_SUBSCRIPTIONS;
    this.fetchImpl = options.fetchImpl;
    this.sourceTimeoutMs = options.sourceTimeoutMs;
    this.fetchSourcesOverride = options.fetchSources;
  }

  getActiveRun(): RunStatus | undefined {
    return this.activeRun;
  }

  async triggerRun(options: TriggerRunOptions): Promise<TriggerRunResult> {
    if (this.activePromise && this.activeRun) {
      return {
        accepted: false,
        run: this.activeRun,
        reason: '已有日报生成任务正在进行中，请等待当前任务完成。',
      };
    }

    const date = options.date ? DateStringSchema.parse(options.date) : formatLocalDate();
    const effectiveMode: 'ai' | 'rules_only' | 'offline' =
      options.mode === 'offline'
        ? 'offline'
        : options.mode === 'rules_only' || !this.llm
          ? 'rules_only'
          : 'ai';

    const runId = `run_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const startedAt = new Date().toISOString();
    const initialRun: RunStatus = {
      runId,
      date,
      trigger: options.trigger,
      mode: effectiveMode,
      status: 'running',
      startedAt,
      message: '正在抓取固定订阅与主动搜索线索…',
      sourceResults: [],
      failedSources: [],
      searchQueries: [],
    };
    this.activeRun = initialRun;

    const taskPromise = (async () => {
      await commitEdition(this.store);
      const latestRealEditionDate = await this.store.getLatestEditionDate();
      const runWithLatest: RunStatus = { ...initialRun, latestRealEditionDate };
      this.activeRun = runWithLatest;
      await this.store.saveRun(runWithLatest);
      return this.executeRun(runWithLatest, effectiveMode);
    })().finally(() => {
      this.activePromise = undefined;
      this.activeRun = undefined;
    });
    this.activePromise = taskPromise;
    return taskPromise;
  }

  async ensureStartupCatchup(date: string = formatLocalDate()): Promise<TriggerRunResult | undefined> {
    if (this.activePromise) {
      return this.activePromise;
    }
    const existingEdition = await this.store.getEdition(date);
    if (existingEdition) {
      return undefined;
    }
    const latestRun = await this.store.getLatestRun(date);
    if (latestRun?.status === 'no_updates') {
      return undefined;
    }
    return this.triggerRun({ date, trigger: 'startup' });
  }

  private async collectSources(date: string, llm?: JsonLlmClient): Promise<FetchSourcesOutput> {
    if (this.fetchSourcesOverride) return this.fetchSourcesOverride({ date, llm });

    const network = { timeoutMs: this.sourceTimeoutMs, fetchImpl: this.fetchImpl };
    const feeds = await fetchAllSubscriptions(this.sources, network);
    const plan = await planActiveSearchQueries(feeds.candidates, llm);
    const search = await runActiveSearch(plan.queries, { ...network, referenceDate: date });
    return {
      candidates: [...feeds.candidates, ...search.candidates],
      sourceResults: [...feeds.sourceResults, ...search.sourceResults],
      searchQueries: plan.queries,
    };
  }

  private async executeRun(
    initialRun: RunStatus,
    effectiveMode: 'ai' | 'rules_only' | 'offline',
  ): Promise<TriggerRunResult> {
    const activeLlm = effectiveMode === 'ai' ? this.llm : undefined;
    const date = initialRun.date;

    try {
      const fetchOutput = await this.collectSources(date, activeLlm);
      const failedSources = fetchOutput.sourceResults.filter((s) => !s.ok);
      const succeededSources = fetchOutput.sourceResults.filter((s) => s.ok);

      if (succeededSources.length === 0 && fetchOutput.candidates.length === 0) {
        const latestReal = await this.store.getLatestEditionDate();
        const failedNames = failedSources.map((s) => s.name).join('、') || '全部信源';
        const failedRun: RunStatus = {
          ...initialRun,
          status: 'failed',
          finishedAt: new Date().toISOString(),
          latestRealEditionDate: latestReal,
          sourceResults: fetchOutput.sourceResults,
          failedSources,
          searchQueries: fetchOutput.searchQueries,
          message: `全部信源获取失败（${normalizeText(failedNames, 240)}），已保留最近一期真实日报${latestReal ? `（${latestReal}）` : ''}与现有收藏。`,
          error: '所有信息源均抓取失败',
        };
        await this.store.saveRun(failedRun);
        return { accepted: true, run: failedRun };
      }

      const seenBeforeToday = await this.store.getSeenEventsBefore(date);
      const clusters = clusterAndDeduplicateCandidates(fetchOutput.candidates, seenBeforeToday);
      const scored = scoreAndFilterClusters(
        clusters, new Date(`${date}T12:00:00`), activeLlm ? MAX_DAILY_ITEMS * selectionPolicy.candidatesPerSlot : MAX_DAILY_ITEMS,
      );

      const curated = await curateScoredClusters(scored, activeLlm);

      if (curated.items.length === 0) {
        const latestReal = await this.store.getLatestEditionDate();
        if (failedSources.length > 0) {
          const failedNames = failedSources.map((s) => s.name).join('、');
          const partialFailedRun: RunStatus = {
            ...initialRun,
            status: 'failed',
            finishedAt: new Date().toISOString(),
            latestRealEditionDate: latestReal,
            sourceResults: fetchOutput.sourceResults,
            failedSources,
            searchQueries: fetchOutput.searchQueries,
            message: `部分信源抓取失败（${normalizeText(failedNames, 240)}），其余信源未产生可用条目，请勿视为无更新，可稍后重试。`,
            error: '部分信源失败且无可用条目',
          };
          await this.store.saveRun(partialFailedRun);
          return { accepted: true, run: partialFailedRun };
        }

        const noUpdatesRun: RunStatus = {
          ...initialRun,
          status: 'no_updates',
          finishedAt: new Date().toISOString(),
          latestRealEditionDate: latestReal,
          sourceResults: fetchOutput.sourceResults,
          failedSources: [],
          searchQueries: fetchOutput.searchQueries,
          message: latestReal
            ? `今日（${date}）已完成全部信源巡检，暂无值得占用时间的新变化；当前保留最近一期（${latestReal}）日报。`
            : `今日（${date}）已完成全部信源巡检，暂无值得占用时间的新变化。`,
        };
        await this.store.saveRun(noUpdatesRun);
        return { accepted: true, run: noUpdatesRun };
      }

      const editionStatus: 'complete' | 'partial' =
        failedSources.length > 0 ? 'partial' : 'complete';
      const warningSuffix =
        failedSources.length > 0
          ? `（注意：${failedSources.map((s) => s.name).join('、')} 获取失败，其余可用内容照常展示）`
          : '';
      const aiWarnSuffix = curated.aiWarning ? ` · ${curated.aiWarning}` : '';

      const edition: Edition = {
        date,
        generatedAt: new Date().toISOString(),
        status: editionStatus,
        mode: curated.usedAi ? 'ai' : effectiveMode === 'offline' ? 'offline' : 'rules_only',
        summaryNote: normalizeText(`${curated.summaryNote}${warningSuffix}${aiWarnSuffix}`, 580),
        items: curated.items,
        sourceFailures: failedSources,
        stats: {
          totalCandidates: fetchOutput.candidates.length,
          deduplicatedClusters: clusters.filter(cluster => !cluster.suppressDuplicate).length,
          selectedCount: curated.items.length,
          searchQueriesUsed: fetchOutput.searchQueries,
        },
      };

      const seenToRecord: SeenEvent[] = curated.items.map((item) => {
        const matchedCluster = scored.find((sc) => sc.cluster.eventKey === item.eventKey)?.cluster;
        return {
          eventKey: item.eventKey,
          canonicalTitle: matchedCluster?.canonicalTitle ?? item.titleZh,
          canonicalUrl: matchedCluster?.canonicalUrl ?? canonicalizeUrl(item.evaluationInput.primaryUrl),
          versionTag: matchedCluster?.versionTags[matchedCluster.versionTags.length - 1],
          lastReportedDate: date,
          lastContentHash: matchedCluster?.contentHash ?? item.itemId,
          lastEvidenceCount:
            matchedCluster?.nonRepostCount ??
            item.sources.filter((s) => s.role !== 'repost').length,
          knownUrls: item.sources.map((s) => canonicalizeUrl(s.url)),
        };
      });

      const completedRun: RunStatus = {
        ...initialRun,
        mode: edition.mode,
        status: editionStatus,
        finishedAt: new Date().toISOString(),
        latestRealEditionDate: date,
        sourceResults: fetchOutput.sourceResults,
        failedSources,
        searchQueries: fetchOutput.searchQueries,
        message:
          editionStatus === 'partial'
            ? `已生成 ${date} 日报（共 ${curated.items.length} 条），但有 ${failedSources.length} 个信源失败，可点击重试补全。`
            : `已生成 ${date} 日报，共筛选 ${curated.items.length} 条高价值变化。`,
      };
      await commitEdition(this.store, { edition, events: seenToRecord, run: completedRun });
      return { accepted: true, run: completedRun, edition };
    } catch (error) {
      const latestReal = await this.store.getLatestEditionDate();
      const errMsg = redactSecrets(error instanceof Error ? error.message : String(error));
      const failedRun: RunStatus = {
        ...initialRun,
        status: 'failed',
        finishedAt: new Date().toISOString(),
        latestRealEditionDate: latestReal,
        message: `日报生成异常：${normalizeText(errMsg, 220)}。已保留上期真实日期与收藏。`,
        error: normalizeText(errMsg, 400),
      };
      await this.store.saveRun(failedRun);
      return { accepted: true, run: failedRun };
    }
  }
}
