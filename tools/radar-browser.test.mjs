import { once } from 'node:events';
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createRadarHttpServer } from '../apps/ai-radar/dist/server/http.js';
import { RadarStore } from '../apps/ai-radar/dist/storage/store.js';
import { CodexEvaluator } from '../apps/ai-radar/dist/evaluation/codex-evaluator.js';
import { GenerationCoordinator } from '../apps/ai-radar/dist/editions/generate-edition.js';
import { makeSampleRadarItem, createTempDataDir } from '../apps/ai-radar/tests/helpers/temp-env.ts';

// 使用打包后的服务、独立临时目录和本地替身，禁止联网选稿或调用真实 Agent。
const fixture = createTempDataDir();
const temp = fixture.dir;
let browser;
try {
  const store = new RadarStore(temp);
  await store.init();
  const codexBin = temp + '/agent',
    log = temp + '/requests';
  const shQuote = (value) => "'" + value.replace(/'/g, "'\\''") + "'";
  writeFileSync(
    codexBin,
    '#!/bin/sh\nif [ "$1" = "--version" ]; then echo test; exit 0; fi\ncat >> ' +
      shQuote(log) +
      '\necho "本地测试替身，当前项目现状未知"\n',
    { mode: 0o700 },
  );
  const coordinator = new GenerationCoordinator({
    store,
    fetchSources: async () => {
      throw Error('test cannot generate');
    },
  });
  let inStartup = true;
  coordinator.getActiveRun = () => (inStartup ? { message: '等待采集' } : null);
  const evaluator = new CodexEvaluator({ codexBin });
  const server = createRadarHttpServer({ store, coordinator, evaluator, llmConfigured: false });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const root = 'http://127.0.0.1:' + server.address().port;
  try {
    const useChrome =
      process.env.PLAYWRIGHT_CHANNEL === 'chrome' ||
      (!process.env.CI &&
        process.platform === 'darwin' &&
        existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'));
    browser = await chromium.launch(useChrome ? { channel: 'chrome' } : {});
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.addInitScript(() => {
      window.addEventListener('securitypolicyviolation', (ev) => {
        console.error('CSP violation: ' + ev.violatedDirective + ' ' + ev.blockedURI);
      });
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (v) => {
            window.copied = v;
          },
        },
      });
    });
    await page.goto(root);
    await page.locator('#refresh-btn').waitFor();
    for (const [i, date] of ['2026-12-17', '2026-12-18'].entries()) {
      const items = [
        makeSampleRadarItem({
          itemId: 'sample_' + i,
          eventKey: 'topic_' + i,
          titleZh: i ? '只读代码审查能否找出跨模块改动的风险？' : '一次上下文压缩实验',
        }),
      ];
      await store.saveEdition({
        date,
        generatedAt: date + 'T02:00:00Z',
        status: 'complete',
        mode: 'ai',
        summaryNote: '验收样例 · 先跑回归测试，再对比不同审查方案的漏报和耗时。',
        items,
        sourceFailures: [],
        stats: {
          totalCandidates: 7,
          deduplicatedClusters: 1,
          selectedCount: 1,
          searchQueriesUsed: ['agent review'],
        },
      });
    }
    await store.saveRun({
      runId: 'run_interrupted', date: '2026-12-19', trigger: 'scheduled', mode: 'rules_only',
      status: 'running', startedAt: '2026-12-19T00:00:00Z', message: '上次生成',
      sourceResults: [], failedSources: [], searchQueries: [],
    });
    inStartup = false;
    await page.getByText('上次生成中断，可手动重试。').waitFor();
    assert.equal(await page.locator('#refresh-btn').isEnabled(), true);
    await page
      .getByText('只读代码审查能否找出跨模块改动的风险？', { exact: true })
      .first()
      .waitFor();
    for (const width of [1440, 1024, 390]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      assert.deepEqual(
        axe.violations.map((v) => v.id),
        [],
      );
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('button[aria-pressed=false]').first().click();
    await page.locator('button[aria-pressed=true]').first().waitFor();
    await page
      .getByRole('button', { name: /2026-12-17/ })
      .first()
      .click();
    await page.getByText('一次上下文压缩实验', { exact: true }).first().waitFor();
    await page.reload();
    await page.getByRole('tab', { name: /我的收藏/ }).click();
    await page.locator('main button[aria-pressed=true]').first().waitFor();
    await page.getByText('补充我的现有做法（可选）', { exact: true }).first().click();
    await page.locator('textarea.baseline').first().fill('先跑回归测试，再提交人工评审');
    await page.getByRole('button', { name: '复制评估提示词' }).first().click();
    const copied = await page.evaluate(() => window.copied);
    assert.ok(copied.includes('先跑回归测试'));
    assert.ok(copied.includes('只读') && copied.includes('https://example.com/tool-release'));
    assert.ok(!existsSync(log), 'evaluation triggered without click');
    const resp = page.waitForResponse((r) => r.url().endsWith('/api/evaluate'));
    await page
      .getByRole('button', { name: /让我的 Agent 评估/ })
      .first()
      .click();
    const out = await (await resp).json();
    assert.ok(readFileSync(log, 'utf8').includes(copied));
    assert.equal(out.evaluation.status, 'completed');
    assert.equal(out.evaluation.prompt, copied);
    await page.locator('main button[aria-pressed=true]').first().click();
    await page.waitForFunction(() => document.getElementById('fav-tab-count')?.textContent === '0');
    const after = await (await fetch(root + '/api/state')).json();
    assert.equal(after.favorites.length, 0);
    assert.equal(after.edition.items.length, 1);
    console.log('favorite persistence, archive, copy, on-demand agent, unbookmark PASS');
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.closeAllConnections();
    server.close();
  }
} finally {
  fixture.cleanup();
}
