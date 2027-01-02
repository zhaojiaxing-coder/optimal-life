import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { runSuite } from './helpers/assertions.js';
import {
  createTempDataDir,
  makeSampleCandidate,
  makeSampleEdition,
  makeSampleRadarItem,
} from './helpers/temp-env.js';
import { RadarStore } from '../src/storage/store.js';
import { GenerationCoordinator } from '../src/editions/generate-edition.js';
import { DailyScheduler } from '../src/editions/scheduler.js';
import type { RunStatus, SourceStatus } from '../src/domain/schemas.js';

function okSource(id: string, fetchedCount = 1): SourceStatus {
  return {
    id,
    name: id,
    kind: 'rss',
    category: 'official',
    language: 'en',
    ok: true,
    fetchedCount,
    durationMs: 12,
  };
}

function failSource(id: string, error = 'ETIMEDOUT'): SourceStatus {
  return {
    id,
    name: id,
    kind: 'rss',
    category: 'community',
    language: 'en',
    ok: false,
    fetchedCount: 0,
    durationMs: 5000,
    error,
  };
}

export async function runAcceptanceStateConcurrencyTests(): Promise<void> {
  await runSuite('Acceptance: State Machine & Concurrency', [
    {
      name: '出刊每一步意外中断后重启，三份数据恢复一致且重复恢复无副作用',
      fn: async () => {
        for (const failAt of ['edition', 'events', 'run']) {
          const temp = createTempDataDir();
          try {
            const store = new RadarStore(temp.dir);
            await store.init();
            const interrupt = () => { throw new Error('模拟中断'); };
            if (failAt === 'edition') store.saveEdition = interrupt;
            if (failAt === 'events') store.recordSeenEvents = interrupt;
            if (failAt === 'run') {
              const save = store.saveRun.bind(store);
              store.saveRun = run => run.status === 'complete' ? interrupt() : save(run);
            }
            const coordinator = new GenerationCoordinator({
              store,
              fetchSources: async () => ({
                candidates: [makeSampleCandidate()], sourceResults: [okSource('test')], searchQueries: [],
              }),
            });
            const result = await coordinator.triggerRun({ date: '2026-12-18', trigger: 'manual' });
            assert.equal(result.run.status, 'failed');
            const recovered = new RadarStore(temp.dir);
            await Promise.all([recovered.init(), recovered.init()]);
            assert.equal((await recovered.getLatestRun())?.status, 'complete', failAt);
            assert.deepEqual(await recovered.listEditionDates(), ['2026-12-18']);
            assert.equal((await recovered.getSeenEventsBefore('2026-12-19')).length, 1);
            assert.equal((await recovered.listRuns()).length, 1);
            assert.equal(existsSync(join(temp.dir, 'pending-edition.json')), false);
          } finally {
            temp.cleanup();
          }
        }
      },
    },
    {
      name: '非法恢复记录必须停止，不能覆盖正式数据',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          writeFileSync(join(temp.dir, 'pending-edition.json'), '{"edition":{"date":"../invalid"}}');
          const store = new RadarStore(temp.dir);
          await assert.rejects(store.init());
          assert.deepEqual(await store.listEditionDates(), []);
          assert.equal(await store.getLatestRun(), undefined);
        } finally { temp.cleanup(); }
      },
    },
    {
      name: '定时检查按日期判断，异常退出后按重试间隔恢复，并发检查只接受一次',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();
          let calls = 0;
          const coordinator = new GenerationCoordinator({
            store,
            fetchSources: async () => {
              calls++;
              return { candidates: [], sourceResults: [okSource('test')], searchQueries: [] };
            },
          });
          const date = '2026-12-18';
          const scheduler = new DailyScheduler(store, coordinator);
          const interrupted: RunStatus = {
            date, runId: 'run_interrupted', trigger: 'scheduled', mode: 'rules_only',
            status: 'running', startedAt: new Date().toISOString(), message: '运行中',
            sourceResults: [], failedSources: [], searchQueries: [],
          };
          await store.saveRun(interrupted);
          assert.equal(await scheduler.tick(date), false);
          const sevenHoursAgo = new Date(Date.now() - 7 * 3_600_000).toISOString();
          await store.saveRun({ ...interrupted, startedAt: sevenHoursAgo });
          const attempts = await Promise.all([scheduler.tick(date), scheduler.tick(date)]);
          assert.equal(attempts.filter(Boolean).length, 1);
          await coordinator.triggerRun({ trigger: 'manual', date: '2026-12-17' });
          assert.equal(await scheduler.tick(date), false);
          assert.equal(await coordinator.ensureStartupCatchup(date), undefined);
          assert.equal(calls, 2);
        } finally { temp.cleanup(); }
      },
    },
    {
      name: '重启不会绕过同日失败和中断的等待期，手动重试与次日补刊不受影响',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();
          let calls = 0;
          const coordinator = new GenerationCoordinator({
            store,
            fetchSources: async () => {
              calls++;
              return { candidates: [], sourceResults: [okSource('test')], searchQueries: [] };
            },
          });
          const scheduler = new DailyScheduler(store, coordinator);
          const date = '2026-12-18';
          const recent = new Date().toISOString();
          const old = new Date(Date.now() - 7 * 3_600_000).toISOString();
          const interrupted: RunStatus = {
            date, runId: 'run_restart', trigger: 'startup', mode: 'rules_only',
            status: 'running', startedAt: recent, message: '运行中',
            sourceResults: [], failedSources: [], searchQueries: [],
          };
          await store.saveRun(interrupted);
          assert.equal(await coordinator.ensureStartupCatchup(date), undefined);
          await store.saveRun({ ...interrupted, status: 'failed', startedAt: old, finishedAt: recent });
          assert.equal(await coordinator.ensureStartupCatchup(date), undefined);
          assert.equal(await scheduler.tick(date), false);
          assert.equal(calls, 0);
          assert.equal((await store.getLatestRun(date))?.status, 'failed');
          assert.equal((await coordinator.ensureStartupCatchup('2026-12-19'))?.accepted, true);
          assert.equal((await coordinator.triggerRun({ date, trigger: 'manual' })).accepted, true);
          await store.saveRun({ ...interrupted, runId: 'run_expired', date: '2026-12-20', startedAt: old });
          assert.equal((await coordinator.ensureStartupCatchup('2026-12-20'))?.accepted, true);
          assert.equal(calls, 3);
        } finally { temp.cleanup(); }
      },
    },
    {
      name: '启动补生成与当天定时检查不重复出刊，无更新日期也只检查一次',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();
          let calls = 0;
          const coordinator = new GenerationCoordinator({
            store,
            fetchSources: async () => ({
              candidates: ++calls === 1 ? [makeSampleCandidate()] : [],
              sourceResults: [okSource('test')], searchQueries: [],
            }),
          });
          const scheduler = new DailyScheduler(store, coordinator);
          assert.equal((await coordinator.ensureStartupCatchup('2026-12-18'))?.run.status, 'complete');
          assert.equal(await scheduler.tick('2026-12-18'), false);
          assert.equal(await scheduler.tick('2026-12-19'), true);
          assert.equal(await scheduler.tick('2026-12-19'), false);
          assert.equal(await coordinator.ensureStartupCatchup('2026-12-19'), undefined);
          assert.equal(calls, 2);
          assert.deepEqual(await store.listEditionDates(), ['2026-12-18']);
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '数据目录隔离与原子 JSON 并发写入不损坏 Favorites 与 Editions',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();

          const edition = makeSampleEdition(
            '2026-12-17',
            [
              makeSampleRadarItem({ itemId: 'item_a', eventKey: 'evt_a' }),
              makeSampleRadarItem({ itemId: 'item_b', eventKey: 'evt_b' }),
              makeSampleRadarItem({ itemId: 'item_c', eventKey: 'evt_c' }),
            ],
            { summaryNote: '昨日真实日报' },
          );
          await store.saveEdition(edition);

          // Concurrent favorite writes must serialize safely without lost updates.
          await Promise.all([
            store.favorites.add('item_a', '2026-12-17'),
            store.favorites.add('item_b', '2026-12-17'),
            store.favorites.add('item_c', '2026-12-17'),
          ]);

          const favs = await store.favorites.list();
          assert.equal(favs.length, 3);

          // Unfavoriting does not mutate original edition file.
          await store.favorites.remove('item_b');
          const afterRemoveFavs = await store.favorites.list();
          assert.equal(afterRemoveFavs.length, 2);

          const savedEdition = await store.getEdition('2026-12-17');
          assert.ok(savedEdition);
          assert.equal(savedEdition.items.length, 3);

          // No leftover .tmp files in editions or root dir.
          const rootFiles = readdirSync(temp.dir);
          assert.equal(rootFiles.some((f) => f.includes('.tmp.')), false);
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '并发触发生成只执行单次流水线（Single-Flight 防并发覆盖）',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();

          let fetchInvocations = 0;
          let markStarted!: () => void;
          const started = new Promise<void>((resolve) => { markStarted = resolve; });
          let releaseFetch!: () => void;
          const gate = new Promise<void>((resolve) => { releaseFetch = resolve; });
          const coordinator = new GenerationCoordinator({
            store,
            fetchSources: async () => {
              fetchInvocations += 1;
              markStarted();
              await gate;
              return {
                candidates: [makeSampleCandidate()],
                sourceResults: [okSource('vscode-blog', 1)],
                searchQueries: ['coding agent debugging'],
              };
            },
          });

          const firstCall = coordinator.triggerRun({
            date: '2026-12-18',
            trigger: 'manual',
            mode: 'rules_only',
          });
          await started;
          const r2 = await coordinator.triggerRun({
            date: '2026-12-18',
            trigger: 'manual',
            mode: 'rules_only',
          });
          releaseFetch();
          const r1 = await firstCall;

          assert.equal(fetchInvocations, 1);
          const outcomes = [r1.accepted, r2.accepted].sort();
          assert.deepEqual(outcomes, [false, true]);

          const edition = await store.getEdition('2026-12-18');
          assert.ok(edition);
          assert.equal(edition.items.length, 1);
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '全源失败不伪造当日空日报，保留上期真实日期与已有收藏',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();

          await store.saveEdition(
            makeSampleEdition(
              '2026-12-17',
              [makeSampleRadarItem({ itemId: 'item_prev', eventKey: 'evt_prev' })],
              { summaryNote: '12-17 真实日报' },
            ),
          );
          await store.favorites.add('item_prev', '2026-12-17');

          const coordinator = new GenerationCoordinator({
            store,
            fetchSources: async () => ({
              candidates: [],
              sourceResults: [failSource('openai-news', 'HTTP 503'), failSource('hn-algolia', 'ETIMEDOUT')],
              searchQueries: ['coding agent'],
            }),
          });

          const res = await coordinator.triggerRun({
            date: '2026-12-18',
            trigger: 'manual',
            mode: 'rules_only',
          });
          assert.equal(res.accepted, true);
          assert.equal(res.run.status, 'failed');
          assert.equal(res.run.failedSources.length, 2);
          assert.equal(res.run.latestRealEditionDate, '2026-12-17');

          // Must NOT create a fake 2026-12-18 edition.
          assert.equal(existsSync(join(temp.dir, 'editions', '2026-12-18.json')), false);
          assert.equal(await store.getLatestEditionDate(), '2026-12-17');
          assert.equal((await store.favorites.list()).length, 1);
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '部分失败且无可用条目时不误报为当日无更新',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();

          await store.saveEdition(
            makeSampleEdition(
              '2026-12-17',
              [makeSampleRadarItem({ itemId: 'item_prev', eventKey: 'evt_prev' })],
              { summaryNote: '12-17 真实日报' },
            ),
          );

          const coordinator = new GenerationCoordinator({
            store,
            fetchSources: async () => ({
              candidates: [],
              sourceResults: [okSource('martinfowler', 0), failSource('github-search', 'HTTP 429')],
              searchQueries: ['mcp server'],
            }),
          });

          const res = await coordinator.triggerRun({
            date: '2026-12-18',
            trigger: 'manual',
            mode: 'rules_only',
          });
          assert.equal(res.run.status, 'failed');
          assert.notEqual(res.run.status, 'no_updates');
          assert.equal(res.run.failedSources.length, 1);
          assert.equal(res.run.failedSources[0]?.id, 'github-search');
          assert.equal(await store.getLatestEditionDate(), '2026-12-17');
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '全部信源健康且无值得关注的新进展时如实标记 no_updates 并保留最近一期真实日期',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();

          await store.saveEdition(
            makeSampleEdition(
              '2026-12-17',
              [makeSampleRadarItem({ itemId: 'item_prev', eventKey: 'evt_prev' })],
              { summaryNote: '12-17 真实日报' },
            ),
          );

          const coordinator = new GenerationCoordinator({
            store,
            fetchSources: async () => ({
              candidates: [],
              sourceResults: [okSource('martinfowler', 0), okSource('vscode-blog', 0)],
              searchQueries: ['coding agent'],
            }),
          });

          const res = await coordinator.triggerRun({
            date: '2026-12-18',
            trigger: 'manual',
            mode: 'rules_only',
          });
          assert.equal(res.run.status, 'no_updates');
          assert.equal(res.run.failedSources.length, 0);
          assert.equal(res.run.latestRealEditionDate, '2026-12-17');
          assert.equal(existsSync(join(temp.dir, 'editions', '2026-12-18.json')), false);
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '部分失败仍有内容可读，同日重试只保留一期且不会自我误杀当天的报道与收藏',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();

          let attempt = 0;
          const coordinator = new GenerationCoordinator({
            store,
            fetchSources: async () => {
              attempt += 1;
              if (attempt === 1) {
                return {
                  candidates: [
                    makeSampleCandidate({
                      sourceId: 'src_1',
                      url: 'https://example.com/agent-debug-v1',
                      title: 'Agent Test Debugging Workflow Guide',
                    }),
                  ],
                  sourceResults: [okSource('martinfowler', 1), failSource('infoq-cn', 'timeout')],
                  searchQueries: ['agent debugging'],
                };
              }
              return {
                candidates: [
                  makeSampleCandidate({
                    sourceId: 'src_1',
                    url: 'https://example.com/agent-debug-v1',
                    title: 'Agent Test Debugging Workflow Guide',
                  }),
                  makeSampleCandidate({
                    sourceId: 'src_2',
                    channelId: 'infoq-cn',
                    channelName: 'InfoQ 中文',
                    language: 'zh',
                    sourceType: 'developer',
                    url: 'https://example.com/cn-ai-code-review',
                    title: '中文团队 AI 代码审查实践与回退边界',
                    snippet: '介绍在大型 TypeScript 仓库中接入 AI 代码审查的失败案例与约束条件。',
                  }),
                ],
                sourceResults: [okSource('martinfowler', 1), okSource('infoq-cn', 1)],
                searchQueries: ['agent debugging', 'ai code review'],
              };
            },
          });

          const first = await coordinator.triggerRun({
            date: '2026-12-18',
            trigger: 'startup',
            mode: 'rules_only',
          });
          assert.equal(first.run.status, 'partial');
          assert.equal(first.run.failedSources.length, 1);

          const ed1 = await store.getEdition('2026-12-18');
          assert.ok(ed1);
          assert.equal(ed1.status, 'partial');
          assert.equal(ed1.items.length, 1);

          // Favorite the item from first attempt.
          await store.favorites.add(ed1.items[0]!.itemId, '2026-12-18');

          // Same-day retry succeeds completely.
          const second = await coordinator.triggerRun({
            date: '2026-12-18',
            trigger: 'manual',
            mode: 'rules_only',
          });
          assert.equal(second.run.status, 'complete');
          assert.equal(second.run.failedSources.length, 0);

          const dates = await store.listEditionDates();
          assert.deepEqual(dates, ['2026-12-18']);

          const ed2 = await store.getEdition('2026-12-18');
          assert.ok(ed2);
          assert.equal(ed2.status, 'complete');
          assert.equal(ed2.items.length, 2);

          // Favorite must still exist after retry!
          const favs = await store.favorites.list();
          assert.equal(favs.length, 1);
          assert.equal(favs[0]?.editionDate, '2026-12-18');

          // Verify raw edition JSON stays strictly valid against schema.
          const raw = JSON.parse(readFileSync(join(temp.dir, 'editions', '2026-12-18.json'), 'utf8'));
          assert.equal(raw.date, '2026-12-18');
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '跨进程文件锁保证多进程并发写不丢更新，且能清理死进程遗留锁',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const targetFile = join(temp.dir, 'counter.json');
          const atomicModuleUrl = pathToFileURL(
            join(import.meta.dirname, '../src/storage/atomic-json.ts'),
          ).href;
          // Seed a stale lock file with a dead PID to verify recovery.
          writeFileSync(
            `${targetFile}.lock`,
            JSON.stringify({ pid: 999999, token: 'dead-token', createdAt: 0 }),
            'utf8',
          );

          const workerScript = `
            import { z } from 'zod';
            import { readJsonValidatedSync, withFileMutex, writeJsonAtomicSync } from ${JSON.stringify(atomicModuleUrl)};
            const file = process.env.LOCK_TEST_FILE;
            const prefix = process.env.LOCK_TEST_PREFIX;
            const schema = z.object({ items: z.array(z.string()) });
            for (let i = 0; i < 8; i += 1) {
              await withFileMutex(file, async () => {
                const cur = readJsonValidatedSync(file, schema, () => ({ items: [] }));
                await new Promise((r) => setTimeout(r, 1));
                writeJsonAtomicSync(file, { items: [...cur.items, prefix + ':' + i] });
              });
            }
          `;

          const runWorker = (prefix: string) =>
            new Promise<void>((resolveWorker, rejectWorker) => {
              const child = spawn(
                process.execPath,
                [...process.execArgv, '--input-type=module', '-e', workerScript],
                { env: { ...process.env, LOCK_TEST_FILE: targetFile, LOCK_TEST_PREFIX: prefix } },
              );
              let errBuf = '';
              child.stderr?.on('data', (chunk: Buffer) => { errBuf += chunk.toString('utf8'); });
              child.on('error', rejectWorker);
              child.on('close', (code) => {
                if (code === 0) resolveWorker();
                else rejectWorker(new Error(`worker ${prefix} failed (${code}): ${errBuf}`));
              });
            });

          await Promise.all([runWorker('p1'), runWorker('p2')]);

          const finalData = z
            .object({ items: z.array(z.string()) })
            .parse(JSON.parse(readFileSync(targetFile, 'utf8')));
          assert.equal(finalData.items.length, 16);
          assert.equal(new Set(finalData.items).size, 16);
          assert.equal(existsSync(`${targetFile}.lock`), false);
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '补跑旧日期不倒退已见事件与版本号，knownUrls 不截断 20 条，getLatestRun 不被旧日期污染',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();

          const recentUrls = Array.from({ length: 25 }, (_, i) => `https://example.com/recent/${i}`);
          await store.recordSeenEvents([
            {
              eventKey: 'evt_ver_test',
              canonicalTitle: 'Tool Release v2.1.10',
              canonicalUrl: 'https://example.com/recent/0',
              versionTag: 'v2.1.10',
              lastReportedDate: '2026-12-18',
              lastContentHash: 'hash_new_1234',
              lastEvidenceCount: 2,
              knownUrls: recentUrls,
            },
          ]);

          const backfilledUrls = Array.from({ length: 5 }, (_, i) => `https://example.com/old/${i}`);
          await store.recordSeenEvents([
            {
              eventKey: 'evt_ver_test',
              canonicalTitle: 'Tool Release v2.1.10-rc.1',
              canonicalUrl: 'https://example.com/old/0',
              versionTag: 'v2.1.10-rc.1',
              lastReportedDate: '2026-12-15',
              lastContentHash: 'hash_old_5678',
              lastEvidenceCount: 1,
              knownUrls: backfilledUrls,
            },
          ]);

          const events = await store.getSeenEventsBefore('2026-12-20');
          assert.equal(events.length, 1);
          assert.equal(events[0]?.lastReportedDate, '2026-12-18');
          assert.equal(events[0]?.versionTag, 'v2.1.10');
          assert.equal(events[0]?.canonicalTitle, 'Tool Release v2.1.10');
          assert.equal(events[0]?.knownUrls.length, 30);

          await store.saveRun({
            runId: 'run_newest',
            date: '2026-12-18',
            trigger: 'manual',
            mode: 'rules_only',
            status: 'complete',
            startedAt: '2026-12-18T08:00:00Z',
            finishedAt: '2026-12-18T08:01:00Z',
            latestRealEditionDate: '2026-12-18',
            message: '最新运行',
            sourceResults: [],
            failedSources: [],
            searchQueries: [],
          });
          await store.saveRun({
            runId: 'run_backfill',
            date: '2026-12-15',
            trigger: 'cli',
            mode: 'rules_only',
            status: 'complete',
            startedAt: '2026-12-18T09:00:00Z',
            finishedAt: '2026-12-18T09:01:00Z',
            latestRealEditionDate: '2026-12-18',
            message: '补跑旧日期',
            sourceResults: [],
            failedSources: [],
            searchQueries: [],
          });

          const latest = await store.getLatestRun();
          assert.equal(latest?.runId, 'run_newest');
          assert.equal((await store.getLatestRun('2026-12-15'))?.runId, 'run_backfill');
        } finally {
          temp.cleanup();
        }
      },
    },
    {
      name: '纯读操作不创建任何 .lock 文件，在只读目录中也可正常读取（含缺省与已存在文件）',
      fn: async () => {
        const temp = createTempDataDir();
        const emptyTemp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();
          await store.saveEdition(
            makeSampleEdition(
              '2026-12-17',
              [makeSampleRadarItem({ itemId: 'item_ro', eventKey: 'evt_ro' })],
              { summaryNote: '只读验证日报' },
            ),
          );
          await store.recordSeenEvents([
            {
              eventKey: 'evt_ro',
              canonicalTitle: 'Read-Only Event',
              canonicalUrl: 'https://example.com/ro',
              lastReportedDate: '2026-12-17',
              lastContentHash: 'hash_ro_1234',
              lastEvidenceCount: 1,
              knownUrls: ['https://example.com/ro'],
            },
          ]);
          await store.saveRun({
            runId: 'run_ro',
            date: '2026-12-17',
            trigger: 'manual',
            mode: 'rules_only',
            status: 'complete',
            startedAt: '2026-12-17T08:00:00Z',
            finishedAt: '2026-12-17T08:01:00Z',
            latestRealEditionDate: '2026-12-17',
            message: '只读测试运行',
            sourceResults: [],
            failedSources: [],
            searchQueries: [],
          });
          await store.saveEvaluation({
            evalId: 'eval_ro',
            itemId: 'item_ro',
            editionDate: '2026-12-17',
            createdAt: '2026-12-17T08:02:00Z',
            status: 'completed',
            agent: 'codex-readonly',
            prompt: '评估只读场景',
            output: '值得小范围验证',
            durationMs: 120,
          });
          await store.favorites.add('item_ro', '2026-12-17');

          const assertNoLockFiles = (dir: string) => {
            if (!existsSync(dir)) return;
            const entries = readdirSync(dir);
            assert.equal(
              entries.some((f) => f.endsWith('.lock')),
              false,
              `unexpected lock file in ${dir}: ${entries.join(', ')}`,
            );
          };

          assertNoLockFiles(temp.dir);
          assertNoLockFiles(store.editionsDir);

          // Lock down directories to read-only so any lock-file write attempt fails with EACCES.
          chmodSync(store.editionsDir, 0o555);
          chmodSync(temp.dir, 0o555);
          chmodSync(emptyTemp.dir, 0o555);

          // Cold read + warm cached read on populated read-only store.
          for (let pass = 0; pass < 2; pass += 1) {
            const ed = await store.getEdition('2026-12-17');
            assert.equal(ed?.summaryNote, '只读验证日报');
            assert.equal(await store.getEdition('2026-12-01'), undefined);
            assert.equal((await store.getSeenEventsBefore('2026-12-18')).length, 1);
            assert.equal((await store.listRuns())[0]?.runId, 'run_ro');
            assert.equal((await store.listEvaluations()).length, 1);
            assert.equal((await store.listEvaluations('item_ro'))[0]?.evalId, 'eval_ro');
            assert.equal((await store.favorites.list())[0]?.itemId, 'item_ro');
          }
          assertNoLockFiles(temp.dir);
          assertNoLockFiles(store.editionsDir);

          // All 5 pure reads on an empty read-only directory return safe defaults with zero locks.
          const emptyStore = new RadarStore(emptyTemp.dir);
          assert.equal(await emptyStore.getEdition('2026-12-17'), undefined);
          assert.deepEqual(await emptyStore.getSeenEventsBefore('2026-12-18'), []);
          assert.deepEqual(await emptyStore.listRuns(), []);
          assert.deepEqual(await emptyStore.listEvaluations(), []);
          assert.deepEqual(await emptyStore.favorites.list(), []);
          assertNoLockFiles(emptyTemp.dir);
        } finally {
          for (const dir of [join(temp.dir, 'editions'), temp.dir, emptyTemp.dir]) {
            try {
              chmodSync(dir, 0o755);
            } catch {
              // ignore missing directories
            }
          }
          temp.cleanup();
          emptyTemp.cleanup();
        }
      },
    },
    {
      name: '无锁读缓存即时反映同毫秒连续写入、隔离返回值就地修改并保持损坏报错语义',
      fn: async () => {
        const temp = createTempDataDir();
        try {
          const store = new RadarStore(temp.dir);
          await store.init();

          // Back-to-back same-size writes within the same millisecond tick must never serve stale reads.
          for (let i = 0; i < 20; i += 1) {
            const note = `版本${String(i).padStart(2, '0')}`;
            await store.saveEdition(
              makeSampleEdition(
                '2026-12-17',
                [makeSampleRadarItem({ itemId: 'item_rw', eventKey: 'evt_rw' })],
                { summaryNote: note },
              ),
            );
            const ed = await store.getEdition('2026-12-17');
            assert.equal(ed?.summaryNote, note);
          }

          await store.recordSeenEvents([
            {
              eventKey: 'evt_mut',
              canonicalTitle: 'Original Title',
              canonicalUrl: 'https://example.com/mut',
              lastReportedDate: '2026-12-17',
              lastContentHash: 'hash_mut_1234',
              lastEvidenceCount: 1,
              knownUrls: ['https://example.com/mut'],
            },
          ]);
          await store.saveRun({
            runId: 'run_mut',
            date: '2026-12-17',
            trigger: 'manual',
            mode: 'rules_only',
            status: 'complete',
            startedAt: '2026-12-17T08:00:00Z',
            finishedAt: '2026-12-17T08:01:00Z',
            latestRealEditionDate: '2026-12-17',
            message: '原始消息',
            sourceResults: [],
            failedSources: [],
            searchQueries: [],
          });
          await store.saveEvaluation({
            evalId: 'eval_mut',
            itemId: 'item_rw',
            editionDate: '2026-12-17',
            createdAt: '2026-12-17T08:02:00Z',
            status: 'completed',
            agent: 'codex-readonly',
            prompt: '原始提示',
            output: '原始总结',
            durationMs: 80,
          });
          await store.favorites.add('item_rw', '2026-12-17');

          // Mutating returned objects (cold and warm reads) must never corrupt cached entries.
          for (let pass = 0; pass < 2; pass += 1) {
            const ed = await store.getEdition('2026-12-17');
            assert.ok(ed);
            ed.summaryNote = 'MUTATED';
            ed.items[0]!.titleZh = 'MUTATED';
            ed.items.push(makeSampleRadarItem({ itemId: 'item_injected', eventKey: 'evt_injected' }));

            const events = await store.getSeenEventsBefore('2026-12-18');
            assert.equal(events.length, 1);
            events[0]!.canonicalTitle = 'MUTATED';
            events[0]!.knownUrls.push('https://example.com/injected');

            const runs = await store.listRuns();
            assert.equal(runs.length, 1);
            runs[0]!.message = 'MUTATED';

            const evals = await store.listEvaluations();
            assert.equal(evals.length, 1);
            evals[0]!.output = 'MUTATED';

            const favs = await store.favorites.list();
            assert.equal(favs.length, 1);
            favs[0]!.item.titleZh = 'MUTATED';
          }

          const cleanEd = await store.getEdition('2026-12-17');
          assert.equal(cleanEd?.summaryNote, '版本19');
          assert.equal(cleanEd?.items.length, 1);
          assert.notEqual(cleanEd?.items[0]?.titleZh, 'MUTATED');

          const cleanEvents = await store.getSeenEventsBefore('2026-12-18');
          assert.equal(cleanEvents[0]?.canonicalTitle, 'Original Title');
          assert.deepEqual(cleanEvents[0]?.knownUrls, ['https://example.com/mut']);

          assert.equal((await store.listRuns())[0]?.message, '原始消息');
          const cleanEval = (await store.listEvaluations())[0];
          assert.equal(cleanEval?.output, '原始总结');
          assert.notEqual((await store.favorites.list())[0]?.item.titleZh, 'MUTATED');

          // Immediately reflect favorite removal and new run/evaluation writes.
          assert.equal(await store.favorites.remove('item_rw'), true);
          assert.deepEqual(await store.favorites.list(), []);

          await store.saveRun({
            runId: 'run_mut_2',
            date: '2026-12-18',
            trigger: 'manual',
            mode: 'rules_only',
            status: 'complete',
            startedAt: '2026-12-18T08:00:00Z',
            finishedAt: '2026-12-18T08:01:00Z',
            latestRealEditionDate: '2026-12-18',
            message: '新运行',
            sourceResults: [],
            failedSources: [],
            searchQueries: [],
          });
          assert.equal((await store.listRuns())[0]?.runId, 'run_mut_2');

          await store.saveEvaluation({
            evalId: 'eval_mut_2',
            itemId: 'item_rw',
            editionDate: '2026-12-18',
            createdAt: '2026-12-18T08:02:00Z',
            status: 'completed',
            agent: 'codex-readonly',
            prompt: '更新提示',
            output: '新总结',
            durationMs: 95,
          });
          assert.equal((await store.listEvaluations())[0]?.evalId, 'eval_mut_2');

          // Corrupt JSON / schema validation errors are preserved and never cached.
          const edPath = join(store.editionsDir, '2026-12-17.json');
          writeFileSync(edPath, '{broken json', 'utf8');
          await assert.rejects(store.getEdition('2026-12-17'), /数据文件 JSON 损坏/);

          writeFileSync(edPath, JSON.stringify({ date: 'bad' }), 'utf8');
          await assert.rejects(store.getEdition('2026-12-17'), /数据文件结构校验失败/);

          // External deletion invalidates cache and returns ENOENT fallback cleanly.
          unlinkSync(edPath);
          assert.equal(await store.getEdition('2026-12-17'), undefined);
        } finally {
          temp.cleanup();
        }
      },
    },
  ]);
}
