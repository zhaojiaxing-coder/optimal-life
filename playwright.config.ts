import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const macChromePath =
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const preferChromeChannel =
  process.env.PLAYWRIGHT_CHANNEL === 'chrome' ||
  (!process.env.CI && process.platform === 'darwin' && existsSync(macChromePath));

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4322',
    trace: 'retain-on-failure',
    ...(preferChromeChannel ? { channel: 'chrome' as const } : {}),
  },
  webServer: {
    command: 'node scripts/serve-dist.mjs',
    url: 'http://127.0.0.1:4322',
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
