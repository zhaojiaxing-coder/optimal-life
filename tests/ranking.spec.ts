import { expect, test } from '@playwright/test';
import { hash, type Article } from '../scripts/sources/service';
import { assess, rank, sample } from '../scripts/sources/ranking';
import { reader } from '../scripts/sources/reader';

// Acceptance from the private reading flow: follow the question, inspect the
// evidence in context and get back to the directory, including on narrow desktops.
test('私人书架从阅读问题进入原文定位，初审与专项核实分开显示', async ({ page }) => {
  const body =
    'For example, each participant writes their choice before the discussion to avoid giving the first speaker more influence.';
  const a: Article = {
    topic: '沟通与谈判',
    title: 'Learning to listen',
    guide: '先写下想法有什么用？',
    url: 'https://example.org/a',
    publisher: '观察记录',
    language: '英文',
    characters: body.length,
    digest: hash(body),
    body,
    license: 'example',
    fetchedAt: '2026-12-17',
  };
  const value = {
    concept: '沟通',
    reason: '发言顺序会怎样影响最后的表决？',
    limit: '需要考虑团队成员是否能独立表达意见。',
    anchor: 'each participant',
    evidence: 1,
    transfer: 4,
    insight: 4,
    support: 3,
    promotion: false,
    risk: 'ordinary',
  };
  const b = {
    ...a,
    digest: hash('fund'),
    topic: '基金',
    url: 'https://example.com/b',
    guide: '如何读懂费用表？',
    body: undefined,
  };
  const rows = rank(
    [a, b].map((article) => ({
      article,
      review: assess(
        article,
        sample(body),
        article === a ? value : { ...value, concept: '费用', reason: '此处不应展示未经核实的数字。' },
      ),
    })),
  );
  for (const width of [1440, 1024]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 768 });
    await page.setContent(reader([a, b], [a.topic, b.topic], [], rows));
    await expect(page.locator('#priority li')).toHaveCount(2);
    await expect(page.locator('#priority')).toContainText('需专项核实');
    await expect(page.locator('body')).not.toContainText('此处不应展示');
    await page.locator('#priority a').filter({ hasText: value.reason }).click();
    const selected = page.locator('article:target');
    await expect(selected.locator('h3')).toContainText(a.title);
    await selected.locator('.review summary').click();
    await expect(selected.locator('.review')).toContainText(value.anchor);
    await expect(selected.locator('.review')).toContainText(value.limit);
    await selected.getByText('跳到依据段落').click();
    const passage = page.locator('mark:target');
    await expect(passage).toBeVisible();
    await expect(passage).toContainText(value.anchor);
    await expect(page.locator('article:has(mark:target) div')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('section:has(mark:target) .top').click();
    await expect(page.locator('nav:target')).toBeVisible();
  }
});
