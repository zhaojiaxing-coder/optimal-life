import AxeBuilder from '@axe-core/playwright';
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { type DB } from '@server/storage/database';
import {
  buildWorkMarkdown,
  createTempLibrary,
  LEAD_MIN_EFFECTIVE_CHARS,
  padProse,
  type WorkMarkdownOptions,
} from './fixtures';

export { buildWorkMarkdown, LEAD_MIN_EFFECTIVE_CHARS, padProse, type WorkMarkdownOptions };

const DEFAULT_AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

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
  const { temp, root, db, cleanup: cleanupTemp } = await createTempLibrary({
    prefix: opts.prefix,
    seed: opts.seed,
  });

  let server: ChildProcess | undefined;

  const stop = async () => {
    if (server && server.exitCode === null && server.kill()) {
      await once(server, 'exit');
    }
    server = undefined;
  };

  const start = async () => {
    await stop();
    server = spawn(process.execPath, ['apps/magazine/cli/start-private.ts'], {
      env: { ...process.env, OPTIMAL_LIFE_HOME: root, PORT: opts.port },
      stdio: 'inherit',
    });
    await expect
      .poll(async () => {
        if (server!.exitCode !== null) {
          throw new Error(`private server exited early with code ${server!.exitCode}`);
        }
        return (await opts.request.get('/').catch(() => null))?.status();
      })
      .toBe(200);
    expect(server.exitCode).toBeNull();
    return server;
  };

  const cleanup = async () => {
    try {
      await stop();
    } finally {
      cleanupTemp();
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
