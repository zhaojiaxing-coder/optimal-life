import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { runSuite } from './helpers/assertions.js';
import { createMockExecutable, createTempDataDir } from './helpers/temp-env.js';
import { createOpenAiJsonClient } from '../src/ai/openai-client.js';
import { buildEvaluationPrompt } from '../src/evaluation/prompt-builder.js';
import { CodexEvaluator } from '../src/evaluation/codex-evaluator.js';
import { createRadarHttpServer } from '../src/server/http.js';
import { GenerationCoordinator } from '../src/editions/generate-edition.js';
import { RadarStore } from '../src/storage/store.js';
import { fetchAllSubscriptions } from '../src/sources/rss-fetcher.js';
import { runActiveSearch } from '../src/sources/active-search.js';
import { planActiveSearchQueries } from '../src/sources/plan-search.js';
import type { Edition, FavoriteEntry, RadarItem } from '../src/domain/schemas.js';

export async function runPipelineE2eTests(): Promise<void> {
  await runSuite('End-to-End Controlled Offline Pipeline & HTTP UI', [
    {
      name: '全链路受控验证：RSS + 主动搜索 + AI 筛选 + 往期/收藏 + 按需只读评估 + 并发 409',
      fn: async () => {
        const temp = createTempDataDir();
        // Start controlled mock server for RSS, HN Algolia, GitHub Search, and OpenAI-compatible API.
        const mockUpstream = createServer((req, res) => {
          const url = new URL(req.url ?? '/', 'http://127.0.0.1');
          if (url.pathname === '/rss-official.xml') {
            res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
            res.end(`<?xml version="1.0" encoding="UTF-8"?>
              <rss version="2.0"><channel><title>Official AI Tool</title>
                <item>
                  <title>Codex Sandbox Skills v2.1.0</title>
                  <link>https://official.example.test/codex-skills-2-1</link>
                  <pubDate>Fri, 18 Dec 2026 06:00:00 GMT</pubDate>
                  <description>Adds on-demand skill loading to reduce context bloat during code review and debugging.</description>
                </item>
              </channel></rss>`);
            return;
          }
          if (url.pathname === '/rss-cn.xml') {
            res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
            res.end(`<?xml version="1.0" encoding="UTF-8"?>
              <rss version="2.0"><channel><title>InfoQ 中文</title>
                <item>
                  <title>大型 TypeScript 仓库的 AI 测试审查实践</title>
                  <link>https://cn.example.test/ts-ai-review</link>
                  <pubDate>Fri, 18 Dec 2026 07:00:00 GMT</pubDate>
                  <description>总结在 CI 与代码审查阶段使用只读代理的边界与常见失败案例。</description>
                </item>
              </channel></rss>`);
            return;
          }
          if (url.pathname === '/hn/search_by_date') {
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                hits: [
                  {
                    objectID: '42001',
                    title: 'Codex Sandbox Skills v2.1.0 failure on nested rules',
                    url: 'https://community.example.test/codex-skills-caveat',
                    author: 'dev_critic',
                    created_at: '2026-12-18T08:00:00Z',
                    points: 95,
                    num_comments: 31,
                    story_text: 'Skill trigger missed critical constraints when description was vague.',
                  },
                ],
              }),
            );
            return;
          }
          if (url.pathname === '/github/search/repositories') {
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                items: [
                  {
                    id: 777,
                    full_name: 'dev-org/ts-eval-harness',
                    html_url: 'https://github.com/dev-org/ts-eval-harness',
                    description: 'Deterministic coding agent test harness for debugging workflows',
                    pushed_at: '2026-12-18T04:00:00Z',
                    stargazers_count: 420,
                    owner: { login: 'dev-org' },
                    topics: ['ai-coding', 'evals'],
                  },
                ],
              }),
            );
            return;
          }
          if (url.pathname === '/v1/chat/completions') {
            const chunks: Buffer[] = [];
            req.on('data', (c: Buffer) => chunks.push(c));
            req.on('end', () => {
              const payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
                messages: Array<{ content: string }>;
              };
              const userContent = payload.messages[1]?.content ?? '';
              if (userContent.includes('rssHeadlines')) {
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    choices: [
                      {
                        message: {
                          content: JSON.stringify({
                            queries: [
                              'Codex Sandbox Skills limitation',
                              'coding agent code review benchmark',
                            ],
                          }),
                        },
                      },
                    ],
                  }),
                );
                return;
              }
              const parsedInput = JSON.parse(userContent) as {
                clusters: Array<{
                  eventKey: string;
                  sources: Array<{ sourceId: string; title: string }>;
                }>;
              };
              const curatedItems = parsedInput.clusters.map((c) => ({
                eventKey: c.eventKey,
                keep: true,
                titleZh: c.sources[0]!.title,
                category: 'ai_coding',
                verdict: 'try',
                verdictReason: '具备独立反馈且直击日常编程工作流。',
                workflowChange: '改变了代码审查与上下文加载阶段。',
                applicableConditions: '已有自动化断言的中小型仓库。',
                evidenceLevel: c.sources.length > 1 ? 'independent_verified' : 'official_demo_only',
                facts: [
                  {
                    text: `来源于 ${c.sources[0]!.title}`,
                    sourceIds: [c.sources[0]!.sourceId],
                  },
                ],
                authorClaims: ['发布方认为可降低上下文噪声。'],
                editorInference: '建议先固定任务对照只读验证。',
                limitationsAndFailures: ['触发描述不清时可能漏加载关键规则。'],
                evaluationEligible: true,
                practiceAndScenario: `试用 ${c.sources[0]!.title}`,
                evidenceSummary: '包含官方说明与社区限制反馈',
              }));
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  choices: [
                    {
                      message: {
                        content: JSON.stringify({
                          summaryNote: '今日共精选出多条聚焦 AI 编程工作流的真实进展。',
                          items: curatedItems,
                        }),
                      },
                    },
                  ],
                }),
              );
            });
            return;
          }
          res.statusCode = 404;
          res.end('not found');
        });

        await new Promise<void>((r) => mockUpstream.listen(0, '127.0.0.1', r));
        const upstreamPort =
          (mockUpstream.address() as { port: number } | null)?.port ?? 0;
        const upstreamBase = `http://127.0.0.1:${upstreamPort}`;

        let appServer: ReturnType<typeof createRadarHttpServer> | undefined;
        try {
          const store = new RadarStore(temp.dir);
          await store.init();

          // Seed a prior edition to test archive switching across dates.
          await store.saveEdition({
            date: '2026-12-17',
            generatedAt: '2026-12-17T08:00:00.000Z',
            status: 'complete',
            mode: 'offline',
            summaryNote: '昨日真实期次',
            items: [
              {
                itemId: 'item_yest_01',
                eventKey: 'evt_yest_01',
                titleZh: '昨日基线工程实践',
                category: 'ai_coding',
                verdict: 'watch',
                verdictReason: '观察中',
                workflowChange: '测试流程',
                applicableConditions: 'TS 仓库',
                evidenceLevel: 'community_claim',
                facts: [{ text: '昨日事实', sourceIds: ['src_yest_1'] }],
                authorClaims: ['主张'],
                editorInference: '推断',
                limitationsAndFailures: ['局限'],
                sources: [
                  {
                    sourceId: 'src_yest_1',
                    channelId: 'martinfowler',
                    channelName: 'Martin Fowler',
                    role: 'original',
                    title: 'Yesterday Article',
                    publisher: 'martinfowler.com',
                    author: 'Martin',
                    url: 'https://martinfowler.com/yesterday',
                    publishedAt: '2026-12-17T05:00:00Z',
                    sourceType: 'developer',
                    language: 'en',
                    snippet: 'Yesterday snippet',
                  },
                ],
                evaluationEligible: true,
                evaluationInput: {
                  practiceAndScenario: '昨日实践',
                  primaryUrl: 'https://martinfowler.com/yesterday',
                  evidenceSummary: '昨日证据',
                },
              },
            ],
            sourceFailures: [],
            stats: {
              totalCandidates: 1,
              deduplicatedClusters: 1,
              selectedCount: 1,
              searchQueriesUsed: [],
            },
          });

          const llm = createOpenAiJsonClient({
            apiKey: 'sk-mock-e2e',
            baseUrl: `${upstreamBase}/v1`,
            model: 'mock-model',
            effort: 'low',
            timeoutMs: 5000,
          });

          const coordinator = new GenerationCoordinator({
            store,
            llm,
            fetchSources: async ({ date, llm: activeLlm }) => {
              const rss = await fetchAllSubscriptions([
                {
                  id: 'official-feed',
                  name: 'Official AI Tool',
                  kind: 'rss',
                  category: 'official',
                  language: 'en',
                  url: `${upstreamBase}/rss-official.xml`,
                  publisher: 'Official',
                },
                {
                  id: 'cn-feed',
                  name: 'InfoQ 中文',
                  kind: 'rss',
                  category: 'developer',
                  language: 'zh',
                  url: `${upstreamBase}/rss-cn.xml`,
                  publisher: 'InfoQ 中文',
                },
              ]);
              const plan = await planActiveSearchQueries(rss.candidates, activeLlm);
              const search = await runActiveSearch(plan.queries, {
                hnApiBase: `${upstreamBase}/hn`,
                githubApiBase: `${upstreamBase}/github`,
                referenceDate: date,
              });
              return {
                candidates: [...rss.candidates, ...search.candidates],
                sourceResults: [...rss.sourceResults, ...search.sourceResults],
                searchQueries: plan.queries,
              };
            },
          });

          const mockCodex = createMockExecutable(
            temp.dir,
            'mock-codex.sh',
            `
OUT_FILE=""
PREV=""
for A in "$@"; do
  if [ "$PREV" = "-o" ]; then OUT_FILE="$A"; fi
  PREV="$A"
done
printf "只读评估完成：建议在单个测试修复任务上固定基线试行。" > "$OUT_FILE"
`,
          );
          const evaluator = new CodexEvaluator({ codexBin: mockCodex, timeoutMs: 5000 });

          appServer = createRadarHttpServer({
            store,
            coordinator,
            evaluator,
            llmConfigured: true,
          });

          await new Promise<void>((r) => appServer!.listen(0, '127.0.0.1', r));
          const appPort =
            (appServer.address() as { port: number } | null)?.port ?? 0;
          const appBase = `http://127.0.0.1:${appPort}`;

          // 1. Trigger generation for 2026-12-18 via HTTP API
          const genRes = await fetch(`${appBase}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date: '2026-12-18' }),
          });
          assert.equal(genRes.status, 200);
          const genData = (await genRes.json()) as {
            run: { status: string };
            edition: Edition | null;
          };
          assert.equal(genData.run.status, 'complete');
          assert.ok(genData.edition);
          assert.ok(genData.edition.items.length >= 2);

          // Verify HTML & static assets serve cleanly without leaking secrets.
          const html = await (await fetch(`${appBase}/`)).text();
          assert.ok(html.includes('AI Radar'));
          assert.equal(html.includes('sk-mock-e2e'), false);
          assert.equal((await fetch(`${appBase}/styles.css`)).status, 200);
          for (const asset of ['app.js', 'card.js', 'evaluation.js', 'baseline.js', 'ui.js']) {
            assert.equal((await fetch(appBase + '/' + asset)).status, 200, asset);
          }

          // 2. Inspect /api/state and verify unified prompt parity + counterexample provenance
          const stateData = (await (
            await fetch(`${appBase}/api/state?date=2026-12-18`)
          ).json()) as {
            dates: string[];
            edition: Edition;
            evaluationPrompts: Record<string, string>;
          };
          assert.deepEqual(stateData.dates, ['2026-12-18', '2026-12-17']);
          const codexItem = stateData.edition.items.find((i: RadarItem) =>
            i.titleZh.includes('Codex Sandbox Skills'),
          );
          assert.ok(codexItem);
          assert.equal(
            codexItem.sources.some((s) => s.role === 'counterexample'),
            true,
          );
          assert.equal(
            stateData.evaluationPrompts[codexItem.itemId],
            buildEvaluationPrompt(codexItem),
          );

          // 3. Favorite item, switch to 2026-12-17, verify favorite persists, then unfavorite
          const favAdd = await fetch(`${appBase}/api/favorites`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ itemId: codexItem.itemId, editionDate: '2026-12-18' }),
          });
          assert.equal(favAdd.status, 200);

          const prevState = (await (
            await fetch(`${appBase}/api/state?date=2026-12-17`)
          ).json()) as {
            edition: Edition;
            favorites: FavoriteEntry[];
          };
          assert.equal(prevState.edition.date, '2026-12-17');
          assert.equal(prevState.favorites.length, 1);
          assert.equal(prevState.favorites[0]?.editionDate, '2026-12-18');

          const favDel = await fetch(`${appBase}/api/favorites/${codexItem.itemId}`, {
            method: 'DELETE',
          });
          assert.equal(favDel.status, 200);
          assert.ok(join(temp.dir, 'editions', '2026-12-18.json'));

          // 4. On-demand read-only evaluation via API
          const evalRes = await fetch(`${appBase}/api/evaluate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ itemId: codexItem.itemId, editionDate: '2026-12-18' }),
          });
          assert.equal(evalRes.status, 200);
          const evalPayload = (await evalRes.json()) as {
            evaluation: { status: string; output: string; prompt: string };
          };
          assert.equal(evalPayload.evaluation.status, 'completed');
          assert.ok(evalPayload.evaluation.output.includes('只读评估完成'));
          assert.equal(
            evalPayload.evaluation.prompt,
            stateData.evaluationPrompts[codexItem.itemId],
          );
          const evaluateWith = (baseline: string) => fetch(`${appBase}/api/evaluate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ itemId: codexItem.itemId, editionDate: '2026-12-18', baseline }),
          });
          assert.equal((await evaluateWith('测'.repeat(501))).status, 400);
          // 让两个请求都完成条目查询再竞争评估，同一条目只允许一个 Agent 运行。
          const getEdition = store.getEdition.bind(store);
          let release!: () => void;
          const bothReading = new Promise<void>((resolve) => { release = resolve; });
          const unblock = setTimeout(release, 5000);
          let reads = 0;
          store.getEdition = async (date) => {
            const edition = await getEdition(date);
            if (++reads === 2) release();
            await bothReading;
            return edition;
          };
          try {
            const replies = await Promise.all([evaluateWith('A'), evaluateWith('B')]);
            assert.deepEqual(replies.map(r => r.status).sort(), [200, 409]);
          } finally {
            clearTimeout(unblock);
            store.getEdition = getEdition;
          }
          const comparison = await evaluateWith('  先跑回归测试，再提交人工评审  ');
          assert.equal(comparison.status, 200);
          const result = await comparison.json() as typeof evalPayload;
          assert.equal(result.evaluation.prompt,
            stateData.evaluationPrompts[codexItem.itemId] + '\n\n我的现有做法是先跑回归测试，再提交人工评审');
          assert.ok(!JSON.stringify(await store.getEdition('2026-12-18')).includes('先跑回归测试'));
        } finally {
          if (appServer) {
            await new Promise<void>((r) => appServer!.close(() => r()));
          }
          await new Promise<void>((r) => mockUpstream.close(() => r()));
          temp.cleanup();
        }
      },
    },
  ]);
}
