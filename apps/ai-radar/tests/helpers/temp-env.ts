import { mkdtempSync, rmSync, writeFileSync, chmodSync } from 'node:fs';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CandidateRecord, Edition, RadarItem } from '../../src/domain/schemas.js';

export function createTempDataDir(prefix = 'ai-radar-test-'): {
  dir: string;
  cleanup: () => void;
} {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  return {
    dir,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

export function makeSampleCandidate(overrides: Partial<CandidateRecord> = {}): CandidateRecord {
  return {
    sourceId: 'src_1',
    channelId: 'zed-blog',
    channelName: 'Zed Blog',
    originKind: 'rss',
    sourceType: 'official',
    language: 'en',
    title: 'Zed Agent Skills v1.4.1 Released',
    url: 'https://zed.dev/blog/agent-skills',
    publisher: 'Zed',
    author: 'Zed Team',
    publishedAt: '2026-12-18T05:00:00Z',
    snippet: 'Adds on-demand skills loading for coding workflows.',
    ...overrides,
  };
}

export function makeSampleEdition(
  date: string,
  items: RadarItem[],
  overrides: Partial<Edition> = {},
): Edition {
  return {
    date,
    generatedAt: `${date}T08:00:00.000Z`,
    status: 'complete',
    mode: 'rules_only',
    summaryNote: `${date} 测试日报`,
    items,
    sourceFailures: [],
    stats: {
      totalCandidates: items.length,
      deduplicatedClusters: items.length,
      selectedCount: items.length,
      searchQueriesUsed: [],
    },
    ...overrides,
  };
}

export function makeSampleRadarItem(overrides: Partial<RadarItem> = {}): RadarItem {
  const itemId = overrides.itemId ?? 'item_sample_01';
  const primaryUrl = overrides.evaluationInput?.primaryUrl ?? 'https://example.com/tool-release';
  return {
    itemId,
    eventKey: overrides.eventKey ?? 'evt_tool_release_v1',
    titleZh: overrides.titleZh ?? '示例 AI 编程工具新增只读沙箱审查模式',
    category: overrides.category ?? 'ai_coding',
    verdict: overrides.verdict ?? 'try',
    verdictReason: overrides.verdictReason ?? '提供可复现的只读代码审查流程，试错成本低。',
    workflowChange:
      overrides.workflowChange ?? '改变了代码审查阶段：在合并前可自动核对边界条件并输出可追溯证据。',
    incrementalNote: overrides.incrementalNote,
    applicableConditions: overrides.applicableConditions ?? '已有自动化测试集的中小型 TypeScript 仓库。',
    evidenceLevel: overrides.evidenceLevel ?? 'independent_verified',
    facts: overrides.facts ?? [
      { text: '官方发布了只读审查 CLI 参数与输出 Schema。', sourceIds: ['src_official_01'] },
      { text: '社区实测在大型 monorepo 上首轮索引耗时约 40 秒。', sourceIds: ['src_counter_01'] },
    ],
    authorClaims: overrides.authorClaims ?? ['作者称可减少人工初审耗时。'],
    editorInference: overrides.editorInference ?? '适合作为静态检查后的辅助审阅步骤，不宜替代单测。',
    limitationsAndFailures: overrides.limitationsAndFailures ?? ['在缺少类型定义的动态脚本中误报率较高。'],
    conceptPrimer: overrides.conceptPrimer,
    sources: overrides.sources ?? [
      {
        sourceId: 'src_official_01',
        channelId: 'vscode-blog',
        channelName: 'VS Code Blog',
        role: 'original',
        title: 'Introducing Read-only Review Mode',
        publisher: 'Example Tool',
        author: 'Maintainer',
        url: primaryUrl,
        publishedAt: '2026-12-18T06:00:00Z',
        sourceType: 'official',
        language: 'en',
        snippet: 'Read-only review mode checks diffs without editing files.',
      },
      {
        sourceId: 'src_counter_01',
        channelId: 'hn-algolia',
        channelName: 'Hacker News Search',
        role: 'counterexample',
        title: 'Monorepo latency notes on Read-only Review Mode',
        publisher: 'Hacker News',
        author: 'dev_user',
        url: 'https://news.ycombinator.com/item?id=999999',
        publishedAt: '2026-12-18T08:00:00Z',
        sourceType: 'community',
        language: 'en',
        snippet: 'Took 40s on initial run and missed dynamic JS edge cases.',
      },
    ],
    evaluationEligible: overrides.evaluationEligible ?? true,
    evaluationInput: overrides.evaluationInput ?? {
      practiceAndScenario: '在代码审查前运行只读沙箱审查',
      primaryUrl,
      evidenceSummary: '官方支持只读模式；社区反例指出动态语言误报较高',
    },
  };
}

export function createMockExecutable(dir: string, filename: string, scriptBody: string): string {
  const filePath = join(dir, filename);
  writeFileSync(filePath, `#!/bin/sh\n${scriptBody}\n`, 'utf8');
  chmodSync(filePath, 0o755);
  return filePath;
}

export function createMockCodex(dir: string, filename: string, scriptBody: string): string {
  return createMockExecutable(
    dir,
    filename,
    `OUT_FILE=""
EXPECT_OUT=0
for A in "$@"; do
  if [ "$EXPECT_OUT" = "1" ]; then OUT_FILE="$A"; EXPECT_OUT=0; continue; fi
  if [ "$A" = "-o" ]; then EXPECT_OUT=1; fi
done
${scriptBody}`,
  );
}

export async function withHttpServer<T>(
  server: Server,
  fn: (info: { base: string; port: number }) => Promise<T>,
): Promise<T> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const addr = server.address();
    if (typeof addr !== 'object' || !addr) {
      throw new Error('HTTP server did not expose a TCP address');
    }
    return await fn({ base: `http://127.0.0.1:${addr.port}`, port: addr.port });
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

export function postJson(
  base: string,
  path: string,
  body: unknown,
  headers?: Record<string, string>,
): Promise<Response> {
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: base,
      ...headers,
    },
    body: JSON.stringify(body),
  });
}
