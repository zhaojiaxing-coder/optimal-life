import AxeBuilder from '@axe-core/playwright';
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { effectiveVisibleChars, LEAD_MIN_EFFECTIVE_CHARS } from '../../src/storage/daily';
import { type DB, openLibrary, openStudy } from '../../src/storage/database';
import { importFolder } from '../../src/storage/import';

export { LEAD_MIN_EFFECTIVE_CHARS };

const DEFAULT_AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Generate unique non-duplicated Chinese paragraphs meeting a minimum effective char count. */
export function padProse(minChars = LEAD_MIN_EFFECTIVE_CHARS + 120, seed = '观察'): string {
  const count = Math.max(1, Math.ceil(minChars / 26) + 2);
  return Array.from(
    { length: count },
    (_, i) => `${seed}样本第${i}组记录了活动地点和通行时间，随后比较不同选项的代价。`,
  ).join('\n\n');
}

function padBodyToTarget(baseBody: string, targetChars: number, seed = '观察'): string {
  if (targetChars <= 0) return baseBody;
  let body = baseBody.trimEnd();
  let chars = effectiveVisibleChars(body);
  if (chars >= targetChars) return body;

  let index = 0;
  while (chars + 35 <= targetChars) {
    body += `\n\n${seed}样本第${index++}组记录了活动地点和通行时间，随后比较不同选项的代价。`;
    chars = effectiveVisibleChars(body);
  }
  const rem = targetChars - chars;
  if (rem > 0) {
    body += '\n\n' + '字'.repeat(rem);
    const diff = targetChars - effectiveVisibleChars(body);
    if (diff > 0) body += '文'.repeat(diff);
  }
  return body;
}

export interface WorkMarkdownOptions {
  slug: string;
  version: string;
  title: string;
  subtitle?: string;
  deck: string;
  author?: string;
  topic: string;
  publishedAt: string;
  readingMinutes: number;
  dailySlot?: 'leadWork' | 'knowledgeWork' | 'discoveryWork' | 'artWork';
  dailyIntro?: string;
  sourceDigest?: string;
  sources?: Array<{
    title: string;
    publisher: string;
    url: string;
    language: string;
    accessNote: string;
    verifiedAt: string;
  }>;
  cover?: {
    src: string;
    width?: number;
    height?: number;
    alt?: string;
    caption?: string;
    credit?: string;
    license?: string;
    sourceUrl?: string;
  };
  body: string;
  /** Target effective visible chars; pass 0 to disable padding, defaults to LEAD_MIN_EFFECTIVE_CHARS + 120 (exact 2800 for 7m). */
  padChars?: number;
}

export function buildWorkMarkdown(opts: WorkMarkdownOptions): string {
  const subtitleLine = opts.subtitle ? `subtitle: "${opts.subtitle}"\n` : '';
  const slotLine = opts.dailySlot ? `dailySlot: ${opts.dailySlot}\n` : '';
  const introLine = opts.dailyIntro ? `dailyIntro: "${opts.dailyIntro}"\n` : '';
  const sourceDigestLine = opts.sourceDigest ? `sourceDigest: "${opts.sourceDigest}"\n` : '';
  const coverBlock = opts.cover
    ? `cover:
  src: "${opts.cover.src}"
  width: ${opts.cover.width ?? 1024}
  height: ${opts.cover.height ?? 768}
  alt: "${opts.cover.alt ?? '初版封面图'}"
  caption: "${opts.cover.caption ?? '测试封面图注'}"
  credit: "${opts.cover.credit ?? '摄影／测试供图'}"
  license: "${opts.cover.license ?? 'CC BY 4.0'}"
  sourceUrl: "${opts.cover.sourceUrl ?? 'https://example.org/cover'}"
`
    : '';
  const sourcesBlock = opts.sources?.length
    ? `sources:\n${opts.sources
        .map(
          (s) => `  - title: "${s.title}"
    publisher: "${s.publisher}"
    url: "${s.url}"
    language: "${s.language}"
    accessNote: "${s.accessNote}"
    verifiedAt: "${s.verifiedAt}"`,
        )
        .join('\n')}\n`
    : '';

  const defaultTarget =
    opts.readingMinutes === 7
      ? LEAD_MIN_EFFECTIVE_CHARS
      : opts.readingMinutes > 7
        ? (opts.readingMinutes - 1) * 400 + 200
        : LEAD_MIN_EFFECTIVE_CHARS + 120;
  const finalBody = padBodyToTarget(opts.body, opts.padChars ?? defaultTarget);

  return `---
slug: ${opts.slug}
version: "${opts.version}"
status: ready
title: "${opts.title}"
${subtitleLine}deck: "${opts.deck}"
kind: essay
processingMode: original
topic: "${opts.topic}"
publishedAt: "${opts.publishedAt}"
readingMinutes: ${opts.readingMinutes}
${slotLine}${introLine}${sourceDigestLine}authors:
  - name: "${opts.author ?? '测试作者'}"
${coverBlock}${sourcesBlock}relatedWorks: []
aliases: []
questions:
  - "核心观察是什么？"
revisionLog:
  - version: "${opts.version}"
    date: "${opts.publishedAt}"
    summary: "版本 ${opts.version} 合成测试稿"
---

${finalBody}
`;
}

export interface PrivateEnv {
  temp: string;
  root: string;
  db: DB;
  start: () => Promise<ChildProcess>;
  stop: () => Promise<void>;
  cleanup: () => Promise<void>;
}

export async function createPrivateEnv(opts: {
  prefix: string;
  port: string;
  request: APIRequestContext;
  seed?: boolean;
}): Promise<PrivateEnv> {
  const temp = mkdtempSync(join(tmpdir(), opts.prefix));
  const root = join(temp, 'data');
  const db = openLibrary(root, true);
  openStudy(root, true).close();
  if (opts.seed !== false) {
    await importFolder(db, root, process.cwd(), true);
  }

  let server: ChildProcess | undefined;

  const stop = async () => {
    if (server && server.exitCode === null && server.kill()) {
      await once(server, 'exit');
    }
    server = undefined;
  };

  const start = async () => {
    await stop();
    server = spawn(process.execPath, ['scripts/start-private.mjs'], {
      env: { ...process.env, OPTIMAL_LIFE_HOME: root, PORT: opts.port },
      stdio: 'inherit',
    });
    await expect
      .poll(async () => (await opts.request.get('/').catch(() => null))?.status())
      .toBe(200);
    expect(server.exitCode).toBeNull();
    return server;
  };

  const cleanup = async () => {
    try {
      await stop();
    } finally {
      try {
        db.close();
      } catch {
        // Ignore already-closed DB handles during teardown.
      }
      rmSync(temp, { recursive: true, force: true });
    }
  };

  return { temp, root, db, start, stop, cleanup };
}

export async function assertNoAxeViolations(
  page: Page,
  label: string,
  tags: string[] = DEFAULT_AXE_TAGS,
): Promise<void> {
  const axe = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(
    axe.violations,
    `Axe violations (${label}): ${JSON.stringify(axe.violations.map((v) => v.id))}`,
  ).toEqual([]);
}
