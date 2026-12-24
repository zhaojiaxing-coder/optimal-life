import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const serveScript = path.join(appRoot, 'bin/serve.ts');
const e2ePort = '14346';

const macChromePath =
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const preferChromeChannel =
  process.env.PLAYWRIGHT_CHANNEL === 'chrome' ||
  (!process.env.CI && process.platform === 'darwin' && existsSync(macChromePath));

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',
  fullyParallel: true,
  // Large single-page courses run two full Axe scans plus 5-viewport reflow checks.
  timeout: 60_000,
  workers: 4,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${e2ePort}`,
    trace: 'retain-on-failure',
    ...(preferChromeChannel ? { channel: 'chrome' as const } : {}),
  },
  webServer: {
    cwd: appRoot,
    command: `node ${JSON.stringify(serveScript)}`,
    env: {
      ...process.env,
      LEARNING_HOST: '127.0.0.1',
      LEARNING_PORT: e2ePort,
    },
    url: `http://127.0.0.1:${e2ePort}`,
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: {
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
