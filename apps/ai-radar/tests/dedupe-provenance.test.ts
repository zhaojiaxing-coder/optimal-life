import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { chmodSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runSuite } from './helpers/assertions.js';
import {
  createTempDataDir,
  makeSampleCandidate,
  withHttpServer,
} from './helpers/temp-env.js';
import { resolveAiLlmConfig } from '../src/config/env.js';
import { parseFeedXml } from '../src/sources/feed-parser.js';
import { fetchAllSubscriptions } from '../src/sources/rss-fetcher.js';
import { runActiveSearch } from '../src/sources/active-search.js';
import { planActiveSearchQueries } from '../src/sources/plan-search.js';
import { DEFAULT_SUBSCRIPTIONS } from '../src/sources/subscriptions.js';
import {
  clusterAndDeduplicateCandidates,
  compareVersionTags,
} from '../src/selection/deduplicate.js';
import { scoreAndFilterClusters } from '../src/selection/score.js';
import { curateScoredClusters } from '../src/selection/curate.js';
import { AiClientError, createOpenAiJsonClient } from '../src/ai/openai-client.js';
import type { CandidateRecord, SeenEvent } from '../src/domain/schemas.js';

export async function runDedupeProvenanceTests(): Promise<void> {
  await runSuite('Dedupe, Provenance & AI Env Validation', [
    {
      name: 'RSS 与 Atom 解析保留出处时间并过滤危险协议链接',
      fn: () => {
        const atom = `<?xml version="1.0" encoding="utf-8"?>
          <feed xmlns="http://www.w3.org/2005/Atom">
            <entry>
              <title>Safe Coding Agent Rules</title>
              <link rel="alternate" href="https://example.com/safe-rules?utm_source=rss" />
              <published>2026-12-18T01:00:00Z</published>
              <updated>2026-12-18T03:00:00Z</updated>
              <author><name>Bob</name></author>
              <summary>&lt;script&gt;alert(1)&lt;/script&gt;&lt;p&gt;Context rules guide.&lt;/p&gt;</summary>
            </entry>
            <entry>
              <title>Unsafe Link</title>
              <link href="javascript:alert(1)" />
              <published>2026-12-18T02:00:00Z</published>
            </entry>
          </feed>`;
        const items = parseFeedXml(atom, {
          id: 'test-atom',
          name: 'Test Atom',
          kind: 'atom',
          category: 'developer',
          language: 'en',
          url: 'https://example.com/feed.atom',
          publisher: 'Example',
        });
        assert.equal(items.length, 1);
        assert.equal(items[0]?.url, 'https://example.com/safe-rules');
        assert.equal(items[0]?.author, 'Bob');
        assert.equal(items[0]?.updatedAt, '2026-12-18T03:00:00.000Z');
        assert.equal(items[0]?.snippet.includes('alert(1)'), false);

        // Undated item must NOT synthesize today's date.
        const undated = parseFeedXml(
          '<rss><channel><item><title>Testing context for AI review</title><link>https://example.test/blog</link></item></channel></rss>',
          {
            id: 'untimed',
            name: 'Untimed',
            kind: 'rss',
            category: 'developer',
            language: 'en',
            url: 'https://example.test/rss.xml',
            publisher: 'Example',
          },
        );
        assert.equal(undated.length, 1);
        assert.equal(undated[0]?.publishedAt, undefined);
        assert.equal(undated[0]?.updatedAt, undefined);
        const onlyUpdate = parseFeedXml(
          '<feed><entry><title>AI tools</title><link href="https://demo.example/post"/><updated>2026-12-18T03:00:00Z</updated></entry></feed>',
          DEFAULT_SUBSCRIPTIONS[0]!,
        );
        assert.equal(onlyUpdate[0]?.publishedAt, undefined);
        assert.equal(onlyUpdate[0]?.updatedAt, '2026-12-18T03:00:00.000Z');
      },
    },
    {
      name: '一个慢源不阻塞后续订阅，并发上限与输出顺序保持稳定',
      fn: async () => {
        const sources = DEFAULT_SUBSCRIPTIONS.slice(0, 3);
        let unblock!: () => void;
        const first = new Promise<void>(resolve => { unblock = resolve; });
        let active = 0;
        const calls: string[] = [];
        const loading = fetchAllSubscriptions(sources, {
          concurrency: 2,
          fetchImpl: async url => {
            calls.push(String(url));
            assert.ok(++active <= 2);
            if (url === sources[0]!.url) await first;
            active--;
            return new Response('<rss><channel/></rss>');
          },
        });
        await new Promise(resolve => setImmediate(resolve));
        const started = calls.length;
        unblock();
        const result = await loading;
        assert.equal(started, 3);
        assert.deepEqual(result.sourceResults.map(s => s.id), sources.map(s => s.id));
      },
    },
    {
      name: '短暂 503 重试一次，保留成功内容，永久性错误不重试',
      fn: async () => {
        const calls = new Map<string, number>();
        const sources = DEFAULT_SUBSCRIPTIONS.slice(0, 2);
        const result = await fetchAllSubscriptions(sources, {
          fetchImpl: async (url) => {
            const key = String(url);
            calls.set(key, (calls.get(key) ?? 0) + 1);
            if (key === sources[1]!.url) return new Response('', { status: 404 });
            if (calls.get(key) === 1) return new Response('', { status: 503 });
            return new Response('<feed><entry><title>AI review</title><link href="https://example.org/test"/></entry></feed>');
          },
        });
        assert.deepEqual(result.sourceResults.map(s => s.ok), [true, false]);
        assert.equal(result.candidates.length, 1);
        assert.equal(calls.get(sources[1]!.url), 1);
      },
    },
    {
      name: '旧版本仍在订阅中时只报新版本，回滚与新增旧记录不算新进展',
      fn: () => {
        const release = (patch: number) => makeSampleCandidate({
          sourceId: 'rel_' + patch, title: 'v2.1.' + patch,
          url: 'https://github.com/alpha/omega/releases/tag/v2.1.' + patch,
        });
        const old = clusterAndDeduplicateCandidates([release(9), release(8)], [])[0]!;
        const seen = [{
          eventKey: old.eventKey, canonicalTitle: old.canonicalTitle, canonicalUrl: old.canonicalUrl,
          lastReportedDate: '2026-12-17', lastContentHash: old.contentHash,
          lastEvidenceCount: old.nonRepostCount, knownUrls: [release(9).url, release(8).url],
          versionTag: 'v2.1.9',
        }];
        const next = clusterAndDeduplicateCandidates([release(10), release(9)], seen)[0]!;
        assert.equal(next.suppressDuplicate, false);
        assert.equal(next.versionTags.at(-1), 'v2.1.10');
        assert.match(next.incrementalNote!, /v2\.1\.10/);
        assert.doesNotMatch(next.incrementalNote!, /v2\.1\.9/);
        assert.equal(clusterAndDeduplicateCandidates([release(7), release(8)], seen)[0]?.suppressDuplicate, true);
      },
    },
    {
      name: '旧版本的 MCP 说明不应混入今天的审查工具更新',
      fn: async () => {
        const notes = ['v2.1.10', 'v2.1.9'].map((title, i) => makeSampleCandidate({
          sourceId: 'rel_' + i, title, url: 'https://github.com/demo/tool/releases/tag/' + title,
          snippet: i ? 'MCP support' : 'AI code review for stacked branches',
          publishedAt: i ? '2026-12-17T12:00:00Z' : '2026-12-18T12:00:00Z',
        }));
        const ranked = scoreAndFilterClusters(clusterAndDeduplicateCandidates(notes, []), new Date('2026-12-18'));
        const result = await curateScoredClusters(ranked);
        assert.equal(result.items.length, 1);
        assert.equal(result.items[0]?.conceptPrimer, undefined);
        assert.equal(result.items[0]?.sources.length, 2);
      },
    },
    {
      name: 'HTTP 200 HTML 错误页判定为抓取失败而非空源',
      fn: async () => {
        const res = await fetchAllSubscriptions(
          [
            {
              id: 'broken-html',
              name: 'Broken HTML',
              kind: 'rss',
              category: 'developer',
              language: 'en',
              url: 'https://example.test/feed.xml',
              publisher: 'Broken',
            },
          ],
          {
            fetchImpl: async () =>
              new Response('<!DOCTYPE html><html><title>Unavailable</title></html>', {
                status: 200,
              }),
          },
        );
        assert.equal(res.sourceResults[0]?.ok, false);
        assert.equal(res.sourceResults[0]?.fetchedCount, 0);
      },
    },
    {
      name: '同事件（官方 + 转载 + 独立反例 + 连续小版本）合并为单条并保留双边出处',
      fn: () => {
        const cands: CandidateRecord[] = [
          makeSampleCandidate({
            sourceId: 'src_official',
            title: 'Zed Agent Skills v1.4.1 Released',
            url: 'https://zed.dev/blog/agent-skills-1-4',
            sourceType: 'official',
          }),
          makeSampleCandidate({
            sourceId: 'src_patch',
            title: 'Zed Agent Skills v1.4.2 Patch Notes',
            url: 'https://zed.dev/blog/agent-skills-1-4-2',
            sourceType: 'official',
            snippet: 'Bugfix for skill frontmatter parsing.',
          }),
          makeSampleCandidate({
            sourceId: 'src_ce',
            channelId: 'hn-algolia',
            channelName: 'HN',
            originKind: 'search',
            sourceType: 'community',
            publisher: 'Hacker News',
            title: 'Zed Agent Skills v1.4.1 failure in monorepo testing',
            url: 'https://news.ycombinator.com/item?id=555111',
            snippet: 'Developer report: skill loader failed on nested workspace rules.',
          }),
        ];

        const clusters = clusterAndDeduplicateCandidates(cands, []);
        assert.equal(clusters.length, 1);
        const cluster = clusters[0]!;
        assert.equal(cluster.hasOfficial, true);
        assert.equal(cluster.hasCounterexample, true);
        assert.ok(cluster.versionTags.includes('v1.4.1'));
        assert.ok(cluster.versionTags.includes('v1.4.2'));
        assert.equal(cluster.sourceRefs.some((s) => s.role === 'original'), true);
        assert.equal(cluster.sourceRefs.some((s) => s.role === 'counterexample'), true);

        // Consecutive pure-version GitHub releases from same repo collapse into 1 cluster.
        const releaseClusters = clusterAndDeduplicateCandidates(
          [
            makeSampleCandidate({
              sourceId: 'rel_1',
              channelId: 'codex-releases',
              title: 'v2.1.43',
              url: 'https://github.com/alpha/omega/releases/tag/v2.1.43',
              snippet: 'Agent coding test fix.',
            }),
            makeSampleCandidate({
              sourceId: 'rel_2',
              channelId: 'codex-releases',
              title: 'v2.1.44',
              url: 'https://github.com/alpha/omega/releases/tag/v2.1.44',
              snippet: 'Agent coding context patch.',
            }),
          ],
          [],
        );
        assert.equal(releaseClusters.length, 1);
      },
    },
    {
      name: '官方公告加 5 篇转载仍为仅官方演示，次日仅新增转载时不重新刊出',
      fn: () => {
        const original = makeSampleCandidate({
          sourceId: 'src_maker',
          channelId: 'maker',
          publisher: 'maker',
          sourceType: 'official',
          title: 'Alpha IDE Coding Agent context pruning',
          url: 'https://maker.example.test/article',
          snippet: 'Agent can index context on demand during review.',
        });
        const reposts = Array.from({ length: 5 }, (_, i) =>
          makeSampleCandidate({
            sourceId: `src_repost_${i}`,
            channelId: `paper${i}`,
            publisher: `paper${i}`,
            originKind: 'search',
            sourceType: 'community',
            title: `Repost: ${original.title}`,
            snippet: 'Benchmark limitation and test failure from the release notes.',
            url: `https://paper${i}.example.test/article`,
          }),
        );

        const day1 = clusterAndDeduplicateCandidates([original, ...reposts], []);
        const scoredDay1 = scoreAndFilterClusters(day1, new Date('2026-12-18T14:00:00Z'));
        assert.equal(scoredDay1.length, 1);
        assert.equal(scoredDay1[0]?.evidenceLevel, 'official_demo_only');

        const seenYesterday: SeenEvent[] = [
          {
            eventKey: day1[0]!.eventKey,
            canonicalTitle: day1[0]!.canonicalTitle,
            canonicalUrl: day1[0]!.canonicalUrl,
            lastReportedDate: '2026-12-17',
            lastContentHash: day1[0]!.contentHash,
            lastEvidenceCount: 1,
            knownUrls: [original.url],
          },
        ];

        const day2RepostsOnly = clusterAndDeduplicateCandidates(
          [original, ...reposts],
          seenYesterday,
        );
        assert.equal(day2RepostsOnly[0]?.suppressDuplicate, true);
      },
    },
    {
      name: '无实质变化的旧闻跨天被抑制；出现新反例或新版本时仅标注增量保留',
      fn: () => {
        const oldCand = makeSampleCandidate({
          sourceId: 'src_old',
          title: 'MCP Context Server Guide',
          url: 'https://example.com/mcp-guide',
          snippet: 'Guide to context servers.',
        });
        const day1 = clusterAndDeduplicateCandidates([oldCand], []);
        assert.equal(day1.length, 1);

        const seenYesterday: SeenEvent[] = [
          {
            eventKey: day1[0]!.eventKey,
            canonicalTitle: day1[0]!.canonicalTitle,
            canonicalUrl: day1[0]!.canonicalUrl,
            lastReportedDate: '2026-12-17',
            lastContentHash: day1[0]!.contentHash,
            lastEvidenceCount: 1,
            knownUrls: ['https://example.com/mcp-guide'],
          },
        ];

        // Day 2 without new evidence -> suppressed
        const day2Same = clusterAndDeduplicateCandidates([oldCand], seenYesterday);
        assert.equal(day2Same[0]?.suppressDuplicate, true);

        // Day 2 with independent counterexample -> kept with incrementalNote
        const day2WithCounter = clusterAndDeduplicateCandidates(
          [
            oldCand,
            makeSampleCandidate({
              sourceId: 'src_new_ce',
              channelId: 'hn-algolia',
              originKind: 'search',
              sourceType: 'community',
              publisher: 'Hacker News',
              title: 'MCP Context Server Guide latency failure in large repos',
              url: 'https://news.ycombinator.com/item?id=888777',
              snippet: 'Independent postmortem shows 12s cold-start regression.',
            }),
          ],
          seenYesterday,
        );
        assert.equal(day2WithCounter[0]?.suppressDuplicate, false);
        assert.ok(day2WithCounter[0]?.incrementalNote?.includes('2026-12-17'));

        // 旧日报保存的是原始链接，同一条反例换了 URL 写法仍然属于旧闻。
        const reports = day2WithCounter[0]!.candidates.map(({ candidate }) => candidate);
        const history = [{ ...seenYesterday[0]!, knownUrls: [
          oldCand.url, 'https://NEWS.ycombinator.com/item/?id=888777',
        ] }];
        assert.equal(clusterAndDeduplicateCandidates(reports, history)[0]?.suppressDuplicate, true);
      },
    },
    {
      name: 'LLM 摘要严格校验 sourceId 与 URL，过滤模型编造引用且不外传私有字段',
      fn: async () => {
        let receivedBody = '';
        // Build cluster first so mock LLM returns exact eventKey + a fabricated sourceId.
        const clusters = clusterAndDeduplicateCandidates(
          [
            makeSampleCandidate({
              sourceId: 'src_real_1',
              title: 'MCP Coding Agent Context Benchmark',
              url: 'https://example.com/mcp-bench',
              snippet: 'Benchmark of coding agent context management and test debugging.',
            }),
          ],
          [],
        );
        const scored = scoreAndFilterClusters(clusters, new Date('2026-12-18T12:00:00Z'));
        assert.equal(scored.length, 1);
        const targetKey = scored[0]!.cluster.eventKey;

        const mockServer = createServer((req, res) => {
          const chunks: Buffer[] = [];
          req.on('data', (c: Buffer) => chunks.push(c));
          req.on('end', () => {
            receivedBody = Buffer.concat(chunks).toString('utf8');
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                choices: [
                  {
                    message: {
                      content: JSON.stringify({
                        summaryNote: '今日完成 1 项 MCP 基准整理',
                        items: [
                          {
                            eventKey: targetKey,
                            keep: true,
                            titleZh: 'MCP 编程代理上下文基准发布',
                            category: 'ai_coding',
                            verdict: 'watch',
                            verdictReason: '提供基准数据但尚缺独立反例。',
                            workflowChange: '改变了上下文注入与测试调试阶段。',
                            applicableConditions: '使用 MCP 的本地仓库。',
                            evidenceLevel: 'official_demo_only',
                            facts: [
                              {
                                text: '来源于真实候选的说明。',
                                sourceIds: ['fabricated_id_999', 'src_real_1'],
                              },
                              {
                                text: '虚构事实：能提升一万倍',
                                sourceIds: ['fabricated_only_000'],
                              },
                            ],
                            authorClaims: ['作者称可提升准确率。'],
                            editorInference: '需对照现有 CLI 工具验证。',
                            limitationsAndFailures: ['尚缺独立复现。'],
                            evaluationEligible: true,
                            practiceAndScenario: '在代码调试中引入 MCP 上下文基准',
                            evidenceSummary: '官方发布基准，尚缺独立复现',
                          },
                        ],
                      }),
                    },
                  },
                ],
              }),
            );
          });
        });

        await withHttpServer(mockServer, async ({ port }) => {
          const client = createOpenAiJsonClient({
            apiKey: 'sk-test-secret-only-header',
            baseUrl: `http://127.0.0.1:${port}/v1`,
            model: 'deepseek-chat',
            effort: 'low',
            timeoutMs: 5000,
          });

          const curated = await curateScoredClusters(scored, client);
          assert.equal(curated.usedAi, true);
          assert.equal(curated.items.length, 1);

          const item = curated.items[0]!;
          // Fabricated sourceIds must be stripped; ungrounded facts must be dropped (not endorsed by real source).
          assert.equal(item.facts.length, 1);
          assert.deepEqual(item.facts[0]?.sourceIds, ['src_real_1']);
          assert.equal(JSON.stringify(curated).includes('一万倍'), false);
          assert.equal(item.sources[0]?.url, 'https://example.com/mcp-bench');
          // API key must never be sent inside prompt payload.
          assert.equal(receivedBody.includes('sk-test-secret-only-header'), false);
          assert.equal(receivedBody.includes('favorites'), false);

          // AI rejecting all clusters returns legitimate empty selection with usedAi=true.
          const emptyAi = await curateScoredClusters(scored, {
            id: 'mock-empty',
            completeJson: async () => ({ summaryNote: '没有可靠进展', items: [] }),
          });
          assert.equal(emptyAi.usedAi, true);
          assert.equal(emptyAi.items.length, 0);
          const rejected = await curateScoredClusters(scored, {
            id: 'mock-reject',
            completeJson: async () => ({ summaryNote: '无实际增量', items: [{eventKey: targetKey, keep: false}] }),
          });
          assert.equal(rejected.usedAi, true);
          assert.equal(rejected.items.length, 0);
          const badCitations = await curateScoredClusters(scored, {
            id: 'mock-no-citations',
            completeJson: async () => ({
              summaryNote: '无法核实的结论',
              items: [{
                ...item, keep: true, ...item.evaluationInput,
                facts: [{text: '模型虚构的事实', sourceIds: ['fake_ref']}],
              }],
            }),
          });
          assert.equal(badCitations.usedAi, false);
          assert.doesNotMatch(JSON.stringify(badCitations), /模型虚构|无法核实的结论/);
          assert.match(badCitations.aiWarning!, /引用/);

          // Upstream HTTP error body must NOT leak into reader-facing warning.
          const errClient = createOpenAiJsonClient(
            {
              apiKey: 'sk-test-secret',
              baseUrl: 'https://mock.example/v1',
              model: 'fake',
              effort: 'low',
              timeoutMs: 1000,
            },
            async () => new Response('upstream returned untrusted content ERR_RESPONSE_01', { status: 400 }),
          );
          const errFallback = await curateScoredClusters(scored, errClient);
          assert.equal(errFallback.usedAi, false);
          assert.equal(JSON.stringify(errFallback).includes('ERR_RESPONSE_01'), false);
        });
      },
    },
    {
      name: '主动搜索规划均匀覆盖中英文与多元信源；同源部分查询 503 不丢失已获命中',
      fn: async () => {
        const synthetic = DEFAULT_SUBSCRIPTIONS.flatMap((feed) =>
          Array.from({ length: feed.maxItems ?? 5 }, (_, idx) =>
            makeSampleCandidate({
              sourceId: `src_${feed.id}_${idx}`,
              channelId: feed.id,
              channelName: feed.name,
              originKind: feed.kind,
              sourceType: feed.category,
              language: feed.language,
              publisher: feed.publisher,
              title: `${feed.name} Coding Agent ${idx}`,
              url: `https://test.example/${feed.id}/${idx}`,
            }),
          ),
        );
        let seenHeadlines: Array<{ publisher: string; language: string; category: string }> = [];
        await planActiveSearchQueries(synthetic, {
          id: 'mock-plan',
          completeJson: async (messages) => {
            const parsed = JSON.parse(messages[1]!.content) as {
              rssHeadlines: Array<{ publisher: string; language: string; category: string }>;
            };
            seenHeadlines = parsed.rssHeadlines;
            return { queries: ['coding agent'] };
          },
        });
        const langs = new Set(seenHeadlines.map((h) => h.language));
        const cats = new Set(seenHeadlines.map((h) => h.category));
        assert.ok(langs.has('zh'));
        assert.ok(langs.has('en'));
        assert.ok(cats.has('official'));
        assert.ok(cats.has('developer'));
        assert.ok(cats.has('research'));

        let hnCall = 0;
        const searchRes = await runActiveSearch(['code review', 'agent'], {
          fetchImpl: async (url) => {
            const u = String(url);
            if (u.includes('github.com')) return new Response(JSON.stringify({ items: [] }));
            if (hnCall++ === 0) {
              return new Response(
                JSON.stringify({
                  hits: [
                    {
                      objectID: '100',
                      title: 'agent coding review report',
                      url: 'https://demo.example/123',
                      created_at: '2026-12-18T01:00:00Z',
                    },
                  ],
                }),
              );
            }
            return new Response(null, { status: 503 });
          },
        });
        assert.equal(searchRes.candidates.length, 1);
        assert.doesNotMatch(searchRes.candidates[0]!.snippet, /code review/);
        const hnStatus = searchRes.sourceResults.find((s) => s.id === 'hn-algolia');
        assert.equal(hnStatus?.ok, false);
        assert.equal(hnStatus?.fetchedCount, 1);
        const github = await runActiveSearch(['agent testing'], {
          fetchImpl: async url => Response.json(String(url).includes('github.com')
            ? { items: [{ full_name: 'example/agent', html_url: 'https://github.com/example/agent',
              created_at: '2020-10-10T00:00:00Z', pushed_at: '2026-12-18T03:00:00Z' }] }
            : { hits: [] }),
        });
        assert.match(github.candidates[0]!.publishedAt!, /^2020-10-10/);
        assert.match(github.candidates[0]!.updatedAt!, /^2026-12-18/);
      },
    },
    {
      name: 'ai.env 拒绝符号链接与过宽权限，支持 OPTIMAL_LIFE_AI_* 与 DEEPSEEK_* 并校验协议与凭据',
      fn: () => {
        const temp = createTempDataDir();
        try {
          const realFile = join(temp.dir, 'real.env');
          const linkFile = join(temp.dir, 'ai.env');
          writeFileSync(realFile, 'DEEPSEEK_API_KEY=sk-symlink-123\n', { encoding: 'utf8', mode: 0o600 });
          chmodSync(realFile, 0o600);
          symlinkSync(realFile, linkFile);

          // Symlink must be ignored.
          assert.equal(resolveAiLlmConfig({ aiEnvPath: linkFile, env: {} }), undefined);

          // World-readable file (0644) must be rejected with chmod 600 hint.
          const looseEnv = join(temp.dir, 'loose.env');
          writeFileSync(looseEnv, 'DEEPSEEK_API_KEY=sk-loose-123\n', 'utf8');
          chmodSync(looseEnv, 0o644);
          assert.throws(() => resolveAiLlmConfig({ aiEnvPath: looseEnv, env: {} }), /chmod 600/);

          // Oversized file (>64KB) must be rejected.
          const hugeEnv = join(temp.dir, 'huge.env');
          writeFileSync(hugeEnv, `DEEPSEEK_API_KEY=${'a'.repeat(70_000)}\n`, 'utf8');
          chmodSync(hugeEnv, 0o600);
          assert.throws(() => resolveAiLlmConfig({ aiEnvPath: hugeEnv, env: {} }), /64 KB/);

          const regularEnv = join(temp.dir, 'good.env');
          writeFileSync(
            regularEnv,
            'DEEPSEEK_API_KEY="sk-good-123"\nDEEPSEEK_BASE_URL=https://api.deepseek.com/v1\nDEEPSEEK_MODEL=deepseek-chat\n',
            'utf8',
          );
          chmodSync(regularEnv, 0o600);
          const cfg = resolveAiLlmConfig({ aiEnvPath: regularEnv, env: {} });
          assert.ok(cfg);
          assert.equal(cfg.apiKey, 'sk-good-123');
          assert.equal(cfg.model, 'deepseek-chat');

          // IPv6 loopback HTTP allowed.
          const ipv6Cfg = resolveAiLlmConfig({
            env: {
              OPTIMAL_LIFE_AI_API_KEY: 'sk-ipv6',
              OPTIMAL_LIFE_AI_BASE_URL: 'http://[::1]:8080/v1',
            },
          });
          assert.equal(ipv6Cfg?.baseUrl, 'http://[::1]:8080/v1');

          // Embedded credentials rejected.
          assert.throws(() =>
            resolveAiLlmConfig({
              env: {
                OPTIMAL_LIFE_AI_API_KEY: 'sk-123',
                OPTIMAL_LIFE_AI_BASE_URL: 'https://user:pass@api.example.com/v1',
              },
            }),
          );

          // Non-HTTPS remote URL must throw.
          assert.throws(() =>
            resolveAiLlmConfig({
              env: {
                OPTIMAL_LIFE_AI_API_KEY: 'sk-123',
                OPTIMAL_LIFE_AI_BASE_URL: 'http://remote.example.com/v1',
              },
            }),
          );
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '预发布版本不吞正式版，短标题不误合并，未来时间不拿加分，部分无效引用保留 summaryNote',
      fn: async () => {
        assert.ok(compareVersionTags('v2.1.10-rc.1', 'v2.1.10') < 0);
        const rc = makeSampleCandidate({
          sourceId: 'rel_rc',
          title: 'v2.1.10-rc.1',
          url: 'https://github.com/alpha/omega/releases/tag/v2.1.10-rc.1',
        });
        const ga = makeSampleCandidate({
          sourceId: 'rel_ga',
          title: 'v2.1.10',
          url: 'https://github.com/alpha/omega/releases/tag/v2.1.10',
        });
        const day1 = clusterAndDeduplicateCandidates([rc], [])[0]!;
        assert.equal(day1.versionTags[0], 'v2.1.10-rc.1');
        const seenRc: SeenEvent[] = [
          {
            eventKey: day1.eventKey,
            canonicalTitle: day1.canonicalTitle,
            canonicalUrl: day1.canonicalUrl,
            versionTag: 'v2.1.10-rc.1',
            lastReportedDate: '2026-12-17',
            lastContentHash: day1.contentHash,
            lastEvidenceCount: 1,
            knownUrls: [rc.url],
          },
        ];
        const day2 = clusterAndDeduplicateCandidates([ga, rc], seenRc)[0]!;
        assert.equal(day2.suppressDuplicate, false);
        assert.equal(day2.versionTags.at(-1), 'v2.1.10');
        assert.match(day2.incrementalNote ?? '', /v2\.1\.10/);

        // Short 1-2 token titles must not collapse via tokenJaccard === 1.
        const shortClusters = clusterAndDeduplicateCandidates(
          [
            makeSampleCandidate({
              sourceId: 's1',
              channelId: 'feed-a',
              title: 'Cursor Update',
              url: 'https://a.example/cursor',
            }),
            makeSampleCandidate({
              sourceId: 's2',
              channelId: 'feed-b',
              title: 'Cursor Update',
              url: 'https://b.example/cursor',
            }),
          ],
          [],
        );
        assert.equal(shortClusters.length, 2);

        // Implausible future timestamp must not earn recency bonus.
        const futureCand = makeSampleCandidate({
          sourceId: 'fut_1',
          channelId: 'community-1',
          sourceType: 'community',
          originKind: 'search',
          title: 'AI tooling',
          snippet: 'New approach',
          publishedAt: '2099-01-01T00:00:00Z',
          url: 'https://future.example/post',
        });
        const futureScored = scoreAndFilterClusters(
          clusterAndDeduplicateCandidates([futureCand], []),
          new Date('2026-12-18T12:00:00Z'),
        );
        assert.equal(futureScored.length, 0);

        // curateScoredClusters preserves summaryNote when skipping only the invalid-ref item.
        const validA = makeSampleCandidate({
          sourceId: 'src_valid_a',
          channelId: 'zed-blog',
          title: 'Zed Coding Agent Review Workflow Guide',
          url: 'https://zed.dev/blog/review-a',
          snippet: 'Code review workflow improvements with tests.',
        });
        const validB = makeSampleCandidate({
          sourceId: 'src_valid_b',
          channelId: 'vscode-blog',
          title: 'VS Code MCP Context Debugging Benchmark',
          url: 'https://code.visualstudio.com/blog/mcp-b',
          snippet: 'Context debugging benchmark for coding agents.',
        });
        const scoredTwo = scoreAndFilterClusters(
          clusterAndDeduplicateCandidates([validA, validB], []),
          new Date('2026-12-18T12:00:00Z'),
        );
        assert.equal(scoredTwo.length, 2);
        const origConsoleError = console.error;
        console.error = () => undefined;
        try {
          const mixed = await curateScoredClusters(scoredTwo, {
            id: 'mock-mixed',
            completeJson: async () => ({
              summaryNote: '保留今日核心总结',
              items: [
                {
                  eventKey: scoredTwo[0]!.cluster.eventKey,
                  keep: true,
                  titleZh: '有效条目',
                  category: 'ai_coding',
                  verdict: 'watch',
                  verdictReason: '有真实引用',
                  workflowChange: '改进审查',
                  applicableConditions: 'TS 仓库',
                  evidenceLevel: 'official_demo_only',
                  facts: [{ text: '真实事实', sourceIds: [scoredTwo[0]!.cluster.sourceRefs[0]!.sourceId] }],
                  authorClaims: [],
                  editorInference: '可观察',
                  limitationsAndFailures: ['待实测'],
                  evaluationEligible: true,
                  practiceAndScenario: '试用',
                  evidenceSummary: '官方说明',
                },
                {
                  eventKey: scoredTwo[1]!.cluster.eventKey,
                  keep: true,
                  titleZh: '无效引用条目',
                  category: 'ai_coding',
                  verdict: 'watch',
                  verdictReason: '引用伪造',
                  workflowChange: '未知',
                  applicableConditions: '未知',
                  evidenceLevel: 'official_demo_only',
                  facts: [{ text: '虚构', sourceIds: ['fake_id_999'] }],
                  authorClaims: [],
                  editorInference: '暂无推断',
                  limitationsAndFailures: [],
                  evaluationEligible: false,
                  practiceAndScenario: '暂无场景',
                  evidenceSummary: '暂无证据',
                },
              ],
            }),
          });
          assert.equal(mixed.usedAi, true);
          assert.equal(mixed.items.length, 1);
          assert.equal(mixed.summaryNote, '保留今日核心总结');
          assert.match(mixed.aiWarning ?? '', /1 条引用/);
        } finally {
          console.error = origConsoleError;
        }
      },
    },
    {
      name: 'RSS / 主动搜索 / LLM 客户端均禁止重定向、限制响应体大小，402 不重试且 429 限长退避重试',
      fn: async () => {
        // 1. RSS redirect: 'error' & >2MB limit
        let rssRedirectSeen: RequestRedirect | undefined;
        let rssCancelCalled = false;
        const rssRes = await fetchAllSubscriptions(
          [
            {
              id: 'redir',
              name: 'Redirect Feed',
              kind: 'rss',
              category: 'developer',
              language: 'en',
              url: 'https://example.test/redir.xml',
              publisher: 'Test',
            },
            {
              id: 'huge',
              name: 'Huge Feed',
              kind: 'rss',
              category: 'developer',
              language: 'en',
              url: 'https://example.test/huge.xml',
              publisher: 'Test',
            },
          ],
          {
            fetchImpl: async (url, init) => {
              rssRedirectSeen = init?.redirect;
              if (String(url).includes('redir')) {
                throw new TypeError('fetch failed', { cause: new Error('unexpected redirect') });
              }
              const stream = new ReadableStream<Uint8Array>({
                start(controller) {
                  controller.enqueue(new Uint8Array(2 * 1024 * 1024 + 10));
                },
                cancel() {
                  rssCancelCalled = true;
                },
              });
              return new Response(stream, { status: 200 });
            },
          },
        );
        assert.equal(rssRedirectSeen, 'error');
        assert.equal(rssRes.sourceResults[0]?.ok, false);
        assert.match(rssRes.sourceResults[0]?.error ?? '', /重定向/);
        assert.equal(rssRes.sourceResults[1]?.ok, false);
        assert.equal(rssCancelCalled, true);

        // 2. Active search redirect: 'error' & >2MB limit
        let searchRedirectSeen: RequestRedirect | undefined;
        let searchCancelCalled = false;
        const searchRes = await runActiveSearch(['agent'], {
          fetchImpl: async (url, init) => {
            searchRedirectSeen = init?.redirect;
            if (String(url).includes('github.com')) {
              const stream = new ReadableStream<Uint8Array>({
                start(controller) {
                  controller.enqueue(new Uint8Array(2 * 1024 * 1024 + 10));
                },
                cancel() {
                  searchCancelCalled = true;
                },
              });
              return new Response(stream, { status: 200 });
            }
            throw new TypeError('fetch failed', { cause: new Error('unexpected redirect') });
          },
        });
        assert.equal(searchRedirectSeen, 'error');
        assert.equal(searchRes.sourceResults.find((s) => s.id === 'hn-algolia')?.ok, false);
        assert.equal(searchRes.sourceResults.find((s) => s.id === 'github-search')?.ok, false);
        assert.equal(searchCancelCalled, true);

        // 3. OpenAI client: 402 fatal (no retry), 429 retries with Retry-After, redirect: 'error', >1MB limit
        let attempts402 = 0;
        const c402 = createOpenAiJsonClient(
          { apiKey: 'sk-test', baseUrl: 'https://mock.example/v1', model: 'm', timeoutMs: 2000 },
          async (_u, init) => {
            assert.equal(init?.redirect, 'error');
            attempts402 += 1;
            return new Response('payment required', { status: 402 });
          },
        );
        await assert.rejects(c402.completeJson([{ role: 'user', content: 'hi' }]), (err: unknown) => {
          return err instanceof AiClientError && err.fatal && err.status === 402;
        });
        assert.equal(attempts402, 1);

        let attempts429 = 0;
        const c429 = createOpenAiJsonClient(
          { apiKey: 'sk-test', baseUrl: 'https://mock.example/v1', model: 'm', timeoutMs: 2000 },
          async () => {
            attempts429 += 1;
            if (attempts429 === 1) {
              return new Response('rate limit', { status: 429, headers: { 'Retry-After': '0' } });
            }
            return Response.json({ choices: [{ message: { content: '{"ok":true}' } }] });
          },
        );
        const okJson = await c429.completeJson([{ role: 'user', content: 'hi' }]);
        assert.deepEqual(okJson, { ok: true });
        assert.equal(attempts429, 2);

        let llmCancelCalled = false;
        const cHuge = createOpenAiJsonClient(
          { apiKey: 'sk-test', baseUrl: 'https://mock.example/v1', model: 'm', timeoutMs: 2000 },
          async () => {
            const stream = new ReadableStream<Uint8Array>({
              start(controller) {
                controller.enqueue(new Uint8Array(1 * 1024 * 1024 + 10));
              },
              cancel() {
                llmCancelCalled = true;
              },
            });
            return new Response(stream, { status: 200 });
          },
        );
        await assert.rejects(cHuge.completeJson([{ role: 'user', content: 'hi' }]), (err: unknown) => {
          return err instanceof AiClientError && err.fatal;
        });
        assert.equal(llmCancelCalled, true);
      },
    },
  ]);
}
