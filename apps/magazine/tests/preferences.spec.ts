import { expect, test } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hash } from '@server/sources/service';
import { feedback } from '@server/sources/preferences';
import { assess, cacheKey, sample } from '@server/sources/ranking';

// User contract: live reordering, independent private feedback and no implicit
// record from browsing. Never change the user's actual workspace or study.
test('私人选题反馈立即重排、可改选、跨标签冲突、可撤销，公开页无反馈入口', async ({ page, request }) => {
  const root = mkdtempSync(join(tmpdir(), 'prefs-web-'));
  const dir = join(root, 'editorial/sources');
  mkdirSync(dir, { recursive: true });
  const save = (name: string, data: unknown) =>
    writeFileSync(join(dir, name + '.json'), JSON.stringify(data));
  const body =
    'For example, calculate the fund fees over the entire holding period, including fees at redemption.';
  const items = ['持有费用计算', '如何计算持有费用', '指数编制规则'].map((title, i) => {
    const a = {
      topic: '基金',
      language: '中文',
      url: 'https://example.org/' + i,
      publisher: '测试',
      title,
      guide: title + '？',
      fetchedAt: '2026-12-17',
      digest: hash(title),
      characters: 800,
    };
    save(hash(a.url), { article: a });
    return a;
  });
  save('index', { articles: items.map((a) => ({ ...a, offline: false })) });
  save('ranking', {
    ranked: items.map((a) => ({
      key: cacheKey(a),
      review: assess(a, sample(body), {
        reason: '基金的费用如何影响最终回报？',
        limit: '不同市场的费用标准不同。',
        concept: a.title,
        evidence: 1,
        anchor: 'fund fees',
        transfer: 3,
        insight: 3,
        support: 3,
        promotion: false,
        risk: 'important',
      }),
    })),
  });
  const port = '14327';
  const base = 'http://127.0.0.1:' + port;
  const server = spawn(process.execPath, ['apps/magazine/cli/start-private.ts'], {
    env: { ...process.env, PORT: port, OPTIMAL_LIFE_HOME: root },
    stdio: 'inherit',
  });
  try {
    await expect
      .poll(async () => (await request.get(base + '/shelf').catch(() => null))?.status())
      .toBe(200);
    await page.goto(base + '/shelf');
    const first = '#a' + items[0]!.digest;
    const entry = page.locator(first);
    const choose = async (name: string) => {
      await entry.getByRole('button', { name, exact: true }).click();
      await expect(entry.getByRole('button', { name, exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    };
    expect(existsSync(join(dir, 'preferences.sqlite'))).toBeFalsy();
    const input = { digest: items[0]!.digest, vote: 'useful', revision: 0 };
    const submit = (data: unknown, origin = base) =>
      request.post(base + '/shelf', { headers: { origin }, data });
    expect((await submit(input, 'https://example.org')).status()).toBe(403);
    expect((await submit({ ...input, vote: 'approve' })).status()).toBe(400);
    expect((await submit({ ...input, digest: hash('unseen') })).status()).toBe(404);
    expect(existsSync(join(dir, 'preferences.sqlite'))).toBeFalsy();
    await page.route('**/shelf', (route) =>
      route.request().method() === 'POST' ? route.fulfill({ status: 503 }) : route.continue(),
    );
    await entry.getByRole('button', { name: '多看这类选题' }).click();
    await expect(entry.getByRole('status')).toContainText('未保存');
    await expect(entry.getByRole('button', { name: '多看这类选题' })).toBeEnabled();
    expect(existsSync(join(dir, 'preferences.sqlite'))).toBeFalsy();
    await page.unroute('**/shelf');
    await choose('多看这类选题');
    await expect(page.locator('#saved')).toContainText('持有费用计算');
    await expect(page.locator('#priority')).toContainText('与你认可的选题相近');
    expect((await submit(input)).status()).toBe(409);
    await page.reload();
    await expect(entry.getByRole('button', { name: '多看这类选题' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await choose('已经知道');
    await expect(page.locator('#priority')).toContainText('指数编制规则');
    await expect(page.locator('#saved')).not.toContainText('持有费用计算');
    await choose('暂时不感兴趣');
    await choose('内容太浅');
    await choose('很有收获');
    await entry.getByRole('button', { name: '撤销反馈' }).click();
    await expect(entry.getByRole('button', { name: '撤销反馈' })).toBeHidden();
    expect(feedback(dir).get(input.digest)?.vote).toBeNull();
    await choose('多看这类选题');
    await expect(page.locator('#saved summary')).toContainText('1');
    // Archived versions can still be forgotten when their digest is no longer in the index.
    save('index', { articles: items.slice(1) });
    await page.reload();
    await page.locator('#history summary').click();
    await expect(page.locator('#history')).toContainText('原版本已移出书架');
    await page.locator('#history button').click();
    await expect(page.locator('#history summary')).toContainText('0');
    expect(feedback(dir).get(input.digest)?.vote).toBeNull();
    expect(existsSync(join(root, 'study.sqlite'))).toBeFalsy();
    expect((await request.get('/shelf')).status()).toBe(404);
  } finally {
    if (server.exitCode === null && server.kill()) await once(server, 'exit');
    rmSync(root, { recursive: true, force: true });
  }
});
