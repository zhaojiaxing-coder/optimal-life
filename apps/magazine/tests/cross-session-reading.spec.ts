import { expect, test } from '@playwright/test';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { importFolder } from '@server/storage/import';
import { issue } from '@server/library/work-queries';
import { assertNoAxeViolations, createPrivateEnv, padProse } from './helpers/private-env';

const slug = 'tomato-chilling-comparison';
const port = '14323';
const baseURL = 'http://127.0.0.1:' + port;
test.use({ baseURL });

// system-research B1–B4, plus the private storage contract.
test('私人阅读库与书房跨期、跨进程保持独立，默认站不含私人稿', async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(60000);
  const { temp, root, db, start, stop, cleanup } = await createPrivateEnv({
    prefix: 'optimal-web-',
    port,
    request,
    seed: false,
  });
  try {
    await start();
    await page.goto('/');
    await expect(page.getByText('新一期正在准备中')).toBeVisible();
    const reserve=join(temp,'reserve');
    mkdirSync(join(reserve,'works'),{recursive:true});
    const essay=readFileSync('apps/magazine/sites/demo/content/works/morning-route-two-streets.md','utf8')
      .replace('slug: morning-route-two-streets','slug: reserve')
      .replace(/relatedWorks:[\s\S]*?(?=^[a-zA-Z])/m,'relatedWorks: []\n');
    writeFileSync(join(reserve,'works/reserve.md'),essay + '\n\n' +
      Array.from({length: 100}, (_, i) => `第${i}次记录街区尺度、通行时间与步行选择，并对比实际付出的代价。`).join('\n\n'));
    await importFolder(db,root,reserve);
    await page.reload();
    await page.locator('a[href="/works/reserve/"]').click();
    await expect(page.locator('.prose')).toBeVisible();
    await page.goto('/');
    await importFolder(db, root, process.cwd(), true);
    await page.reload();
    await expect(page.locator('h1')).toContainText('番茄');
    await expect(page.locator('.lead-figure img')).toHaveAttribute(
      'src',
      /^\/media\/[a-f0-9]{64}$/,
    );
    const mediaSrc = await page.locator('.lead-figure img').getAttribute('src');
    expect(mediaSrc).toBeTruthy();
    const mediaRes = await request.get(mediaSrc!);
    expect(mediaRes.status()).toBe(200);
    expect(mediaRes.headers()['cache-control']).toBe('private, max-age=31536000, immutable');
    const etag = mediaRes.headers()['etag'];
    expect(etag).toMatch(/^"[a-f0-9]{64}"$/);
    const media304 = await request.get(mediaSrc!, { headers: { 'if-none-match': etag! } });
    expect(media304.status()).toBe(304);
    await page.getByRole('link',{name:'检索'}).click();
    await expect(page.locator('.pa-nav a', { hasText: '文章库' })).toBeVisible();
    await expect(page.locator('.pa-nav a', { hasText: '选题书架' })).toBeVisible();
    await page.getByRole('searchbox').fill('西红柿');
    await page.getByRole('button',{name:'查找'}).click();
    await expect(page.locator('.library article .kicker')).toHaveText('别称命中');
    await page.screenshot({path:'apps/magazine/build/screenshots/09-private-search.png'});
    await page.goto('/');
    await page.locator('.lead-cta').click();
    await expect(page.locator('.prose img')).toHaveAttribute('src', /^\/media\//);
    await expect(page.locator('.prose details').first()).toBeAttached();
    await expect(page.locator('img').first()).toHaveJSProperty('complete', true);
    expect(
      await page
        .locator('img')
        .first()
        .evaluate((img) => (img as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
    await page.getByRole('button', { name: '收藏到书房' }).click();
    await expect(page.getByRole('button', { name: '取消收藏' })).toBeVisible();
    const section = page.locator('.prose h2').nth(1);
    const anchor = await section.getAttribute('id');
    await page.mouse.wheel(0, 120);
    await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(0);
    await section.evaluate((el) => el.scrollIntoView());
    await expect(page.locator('.study-tools [data-progress-status]')).toHaveText('进度已保存');
    await page.close();
    await stop();
    const next = issue(db)!.issue;
    next.issueNumber = 2;
    next.issueCode = '第 02 期';
    next.plannedDate = next.issuedAt = '2026-12-17';
    next.leadWork.version = '2.0';
    delete next.knowledgeWork;
    delete next.discoveryWork;
    delete next.artWork;
    mkdirSync(join(temp, 'issues'));
    mkdirSync(join(temp, 'works'));
    const md = readFileSync('apps/magazine/sites/demo/content/works/morning-route-two-streets.md', 'utf8')
      .replace('slug: morning-route-two-streets', 'slug: ' + slug)
      .replace('version: "1.0"', 'version: "2.0"')
      .replace(/^title: .+$/m, 'title: 仓外特有标题')
      .replace(/relatedWorks:[\s\S]*?(?=^[a-zA-Z])/m, 'relatedWorks: []\n');
    writeFileSync(
      join(temp, 'works/v2.md'),
      md + '\n\n' + padProse() + '\n\n## 第四章\n\n仓外独有章节\n',
    );
    writeFileSync(join(temp, 'issues/2.json'), JSON.stringify(next));
    await importFolder(db, root, temp);
    const demo = await request.get('http://127.0.0.1:4322/works/' + slug + '/');
    expect(await demo.text()).not.toContain('仓外独有章节');
    expect((await request.get('http://127.0.0.1:4322/study/')).status()).toBe(404);
    await start();
    const tabContext = await browser.newContext({ baseURL, viewport: { width: 1024, height: 768 } });
    const tab = await tabContext.newPage();
    await tab.goto('/');
    await expect(tab.locator('h1')).toHaveText('仓外特有标题');
    await tab.goto('/works/reserve/');
    await expect(tab.locator('.masthead-issue-code')).toHaveCount(0);
    await expect(tab.locator('.article-byline')).toContainText('入库日期');
    await tab.goto('/works/' + slug + '/');
    await expect(tab.locator('.article-byline')).toContainText('发刊日期：2026年12月17日');
    await tab.goto('/');
    await expect(tab.locator('.resume-line a')).toHaveAttribute('href',new RegExp('#'+anchor+'$'));
    await tab.getByRole('link', { name: '书房' }).click();
    const resume = tab.locator('article a').first();
    await expect(resume).toHaveAttribute('href', new RegExp('#' + anchor + '$'));
    await tab.screenshot({path:'apps/magazine/build/screenshots/10-private-study.png'});
    await resume.click();
    await expect(tab.locator('.prose h2').nth(1)).toBeInViewport();
    await expect(tab.getByText('查看当前版 v2.0')).toBeAttached();
    await expect(tab.locator('.masthead-issue-code')).toHaveText('第 01 期');
    await tab.getByRole('button', { name: '取消收藏' }).click();
    await expect(tab.getByRole('button', { name: '收藏到书房' })).toBeVisible();
    await tab.goto('/study/');
    await expect(tab.locator('article a')).toHaveCount(1);
    renameSync(join(root,'study.sqlite'),join(root,'held.sqlite'));
    await tab.reload();
    await expect(tab.getByRole('alert')).toContainText('书房暂不可用');
    renameSync(join(root,'held.sqlite'),join(root,'study.sqlite'));
    await tab.getByRole('link',{name:'重试读取'}).click();
    await expect(tab.locator('article a')).toHaveCount(1);
    await tab.goto('/search/?q=仓外独有章节');
    await tab.locator('article a').click();
    await expect(tab.locator('.prose h2').last()).toBeInViewport();
    await tab.goBack();
    await expect(tab.getByRole('searchbox')).toHaveValue('仓外独有章节');
    await tab.goto('/study/');
    await expect(tab.locator('article a').first()).toHaveAttribute('href', new RegExp('#' + anchor + '$'));
    await tab.goto('/search/?q=未出现的关键词');
    await expect(tab.getByText(/没有匹配内容/)).toBeVisible();
    db.exec('DROP TABLE search');
    await tab.goto('/search/?q=仓外独有章节');
    await expect(tab.getByRole('alert')).toContainText('暂不可用');
    await expect(tab.getByRole('searchbox')).toHaveValue('仓外独有章节');
    await tab.goto('/works/' + slug + '/');
    await tab.route('**/record', (r) => r.fulfill({ status: 503 }));
    await tab.getByRole('button', { name: '收藏到书房' }).click();
    await expect(tab.getByText(/收藏未保存/)).toBeVisible();
    await expect(tab.getByRole('button', { name: '收藏到书房' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await tab.mouse.wheel(0,120);
    await tab
      .locator('.prose h2')
      .last()
      .evaluate((el) => el.scrollIntoView());
    await expect(tab.getByText(/进度未保存/)).toBeAttached();
    expect((await request.get('/works/absent/')).status()).toBe(404);
    expect((await request.get('/reading.sqlite')).status()).toBe(404);
    expect((await request.get('/issues/?page=99999999999999999999')).status()).toBe(200);
    for (const route of ['/', '/library/', '/issues/', '/search/', '/study/', '/404', '/shelf']) {
      await tab.goto(route);
      if (route === '/404') {
        await expect(tab.locator('meta[name="viewport"]')).toHaveCount(1);
      }
      if (route !== '/shelf') {
        await expect(tab.locator('.pa-nav a', { hasText: '文章库' })).toBeVisible();
        await expect(tab.locator('.pa-nav a', { hasText: '选题书架' })).toBeVisible();
      } else {
        await expect(tab.locator('a.skip-link[href="#main-content"]')).toHaveCount(1);
        await tab.evaluate(() => localStorage.setItem('ol:theme', 'dark'));
        await tab.reload();
        await expect(tab.locator('html')).toHaveAttribute('data-theme', 'dark');
        await tab.evaluate(() => localStorage.removeItem('ol:theme'));
      }
      await assertNoAxeViolations(tab, `private ${route}`);
    }
    await tabContext.close();
    const plain = await browser.newPage({ baseURL, javaScriptEnabled: false });
    await plain.goto('/issues/');
    await plain.getByRole('link', { name: next.themeTitle }).last().click();
    await expect(plain.locator('.masthead-issue-code')).toHaveText('第 01 期');
    await plain.locator('.lead-cta').click();
    await expect(plain.locator('h1')).toContainText('番茄');
    await expect(plain.locator('.article-byline')).toContainText('2026年');
    await expect(plain.locator('.prose')).not.toContainText('仓外独有章节');
    await plain.close();
  } finally {
    await cleanup();
  }
});
