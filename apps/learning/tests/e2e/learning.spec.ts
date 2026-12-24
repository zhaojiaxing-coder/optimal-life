import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const SCHEDULE_RE = /第[0-9一二三四]周|四周路线|每天约|每天\s*\d+\s*小时|3\s*小时超快速|26\s*天/;
const LEGACY_BADGE_RE = /暂缓|\[基础\]|\[常见\]|\[工程\]|\[场景\]/;
const FORBIDDEN_COPY_RE = /暂不纳入本课程|边界控制|双维分离|0\s*个或多个/;
const HUB_FORBIDDEN_RE = /ol:learn|apps\/learning|index\.ts|无强制排期|共用同一套渲染器|双维/;

async function assertNoAxeViolations(page: Page, label: string): Promise<void> {
  const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(
    axe.violations,
    `Axe violations (${label}): ${JSON.stringify(axe.violations.map((v) => v.id))}`,
  ).toEqual([]);
}

async function assertNavLinksFullyVisible(page: Page, routeLabel: string): Promise<void> {
  const navCheck = await page.evaluate(() => {
    const nav = document.querySelector('.lp-nav');
    const bar = document.querySelector('.lp-bar');
    if (!nav || !bar) return null;
    const navRect = nav.getBoundingClientRect();
    const links = Array.from(nav.querySelectorAll('a')).map((a) => {
      if (a.textContent === null) throw new Error('nav link missing textContent');
      const r = a.getBoundingClientRect();
      return {
        text: a.textContent.trim(),
        left: r.left,
        right: r.right,
        width: r.width,
        height: r.height,
        clippedInNav: r.left < navRect.left - 1 || r.right > navRect.right + 1,
        clippedInViewport: r.left < -1 || r.right > window.innerWidth + 1,
      };
    });
    return {
      navScrollWidth: nav.scrollWidth,
      navClientWidth: nav.clientWidth,
      barScrollWidth: bar.scrollWidth,
      barClientWidth: bar.clientWidth,
      links,
    };
  });
  expect(navCheck, `missing nav on ${routeLabel}`).not.toBeNull();
  expect(navCheck!.navScrollWidth, `nav horizontal scroll on ${routeLabel}`).toBeLessThanOrEqual(
    navCheck!.navClientWidth + 1,
  );
  expect(navCheck!.barScrollWidth, `header bar overflow on ${routeLabel}`).toBeLessThanOrEqual(
    navCheck!.barClientWidth + 1,
  );
  expect(navCheck!.links.map((l) => l.text)).toEqual(['总览', 'Python', 'Go', 'TypeScript']);
  for (const link of navCheck!.links) {
    expect(link.clippedInNav, `nav link "${link.text}" clipped in container on ${routeLabel}`).toBe(false);
    expect(link.clippedInViewport, `nav link "${link.text}" clipped in viewport on ${routeLabel}`).toBe(false);
    expect(link.width, `nav link "${link.text}" collapsed on ${routeLabel}`).toBeGreaterThan(10);
    expect(link.height, `nav link "${link.text}" collapsed on ${routeLabel}`).toBeGreaterThan(20);
  }
}

async function assertThemePopoverWithinViewport(page: Page, label: string): Promise<void> {
  const trigger = page.locator('[data-lp-theme-popover] > summary');
  await expect(trigger).toBeVisible();
  await trigger.click();
  const panel = page.locator('.lp-theme-panel');
  await expect(panel).toBeVisible();
  const rect = await panel.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, iw: window.innerWidth };
  });
  expect(rect.left, `theme popover clipped left (${label})`).toBeGreaterThanOrEqual(-1);
  expect(rect.right, `theme popover clipped right (${label})`).toBeLessThanOrEqual(rect.iw + 1);
  await page.keyboard.press('Escape');
}

async function assertNoOverflowAcrossViewports(page: Page, routeLabel: string): Promise<void> {
  for (const vp of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 720 },
  ]) {
    await page.setViewportSize(vp);
    const label = `${routeLabel} @ ${vp.width}x${vp.height}`;
    const metrics = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    expect(metrics.sw, `horizontal overflow on ${label}`).toBeLessThanOrEqual(metrics.iw + 1);
    await assertNavLinksFullyVisible(page, label);
    if (vp.width <= 390) {
      await assertThemePopoverWithinViewport(page, label);
    }
  }
}

async function assertAnchorHeadingNotObscured(
  page: Page,
  linkSelector: string,
  headingSelector: string,
  label: string,
): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator(linkSelector).click();
  await expect
    .poll(
      async () =>
        page.evaluate((sel) => {
          const header = document.querySelector('.lp-bar');
          const heading = document.querySelector(sel);
          if (!header || !heading) return { ok: false, reason: 'missing element' };
          const hRect = header.getBoundingClientRect();
          const tRect = heading.getBoundingClientRect();
          const ok = tRect.top >= hRect.bottom - 1 && tRect.bottom <= window.innerHeight + 1;
          return {
            ok,
            headerBottom: Math.round(hRect.bottom),
            targetTop: Math.round(tRect.top),
            targetBottom: Math.round(tRect.bottom),
            vh: window.innerHeight,
          };
        }, headingSelector),
      { message: `anchor target obscured or off-screen (${label})` },
    )
    .toMatchObject({ ok: true });
}

async function assertFirstScreenReadability(page: Page, routeLabel: string): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => window.scrollTo(0, 0));
  for (const text of ['知识点', '面试题', '视频与资料']) {
    const link = page.locator('.lp-quick-nav a', { hasText: text });
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box, `quick link ${text} missing box on ${routeLabel}`).not.toBeNull();
    expect(box!.y + box!.height, `quick link ${text} below fold on desktop ${routeLabel}`).toBeLessThanOrEqual(900);
  }
  // 入门页应先给可读的程序、输出和配套视频，再提供进阶项目与面试题。
  await expect(page.locator('[data-lp-basic]:visible')).toHaveCount(1);
  for (const selector of ['h2', '.lp-sample code', '.lp-result', '[data-lp-video]']) {
    await expect(page.locator(`#basic-print ${selector}`).first()).toBeInViewport({ ratio: 1 });
  }
  await expect(page.locator('#basic-print .lp-result').first()).toContainText('24');
  await expect(page.locator('[data-lp-player]')).toBeHidden();
  await expect(page.locator('iframe')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('#basic-print .lp-sample code').first()).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#basic-print [data-lp-video]').first()).toBeInViewport({ ratio: 1 });
  for (const text of ['知识点', '面试题', '视频与资料']) {
    const link = page.locator('.lp-quick-nav a', { hasText: text });
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box, `quick link ${text} missing box on mobile ${routeLabel}`).not.toBeNull();
    expect(
      box!.y + box!.height,
      `quick link ${text} below fold on mobile 390x844 ${routeLabel}`,
    ).toBeLessThanOrEqual(844);
  }

  await assertAnchorHeadingNotObscured(page, '.lp-quick-nav a[href="#questions"]', '#questions-heading', `${routeLabel} #questions @390`);
  await assertAnchorHeadingNotObscured(page, '.lp-quick-nav a[href="#resources"]', '#resources-heading', `${routeLabel} #resources @390`);
  await assertAnchorHeadingNotObscured(page, '.lp-quick-nav a[href="#roadmap"]', '#roadmap-heading', `${routeLabel} #roadmap @390`);

  const orderOk = await page.evaluate(() => {
    const ids = ['roadmap', 'questions', 'resources', 'study-notes'];
    const els = ids.map((id) => document.getElementById(id));
    if (els.some((el) => !el)) return false;
    return els.every((el, idx) => {
      if (idx === 0) return true;
      return Boolean(els[idx - 1]!.compareDocumentPosition(el!) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });
  expect(orderOk, `section order should be roadmap -> questions -> resources -> study-notes on ${routeLabel}`).toBe(true);
}

async function assertNoRawBackticksOutsideCode(page: Page, routeLabel: string): Promise<void> {
  const leakingSnippets = await page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const found: string[] = [];
    let node: Node | null = walker.nextNode();
    while (node) {
      const parent = node.parentElement;
      if (
        parent &&
        !parent.closest('code, pre, script, style, textarea') &&
        node.nodeValue &&
        node.nodeValue.includes('`')
      ) {
        found.push(node.nodeValue.trim().slice(0, 60));
      }
      node = walker.nextNode();
    }
    return found;
  });
  expect(leakingSnippets, `unparsed backticks on ${routeLabel}`).toEqual([]);
}

test('总览页：课程顺序、卡片对齐、无障碍与多视口回流', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-surface', 'learning');
  await expect(page.locator('.lp-nav a')).toHaveText(['总览', 'Python', 'Go', 'TypeScript']);
  await expect(page.locator('.lp-nav a[aria-current="page"]')).toHaveText('总览');

  const cardSlugs = await page.locator('[data-lp-course-card]').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-lp-course-card')),
  );
  expect(cardSlugs).toEqual(['python', 'go', 'typescript']);
  const hubText = await page.locator('body').innerText();
  expect(hubText).not.toMatch(HUB_FORBIDDEN_RE);
  expect(hubText).toContain('订单查询');
  expect(hubText).not.toMatch(/\bJava\b/);

  const cardMetrics = await page.locator('[data-lp-course-card]').evaluateAll((cards) =>
    cards.map((card) => {
      const stats = card.querySelector('.lp-course-card-stats');
      const cta = card.querySelector('.lp-course-card-cta');
      if (!stats || !cta) throw new Error('course card missing stats or cta element');
      return { statsTop: stats.getBoundingClientRect().top, ctaBottom: cta.getBoundingClientRect().bottom };
    }),
  );
  expect(Math.max(...cardMetrics.map((m) => m.statsTop)) - Math.min(...cardMetrics.map((m) => m.statsTop))).toBeLessThanOrEqual(2);
  expect(Math.max(...cardMetrics.map((m) => m.ctaBottom)) - Math.min(...cardMetrics.map((m) => m.ctaBottom))).toBeLessThanOrEqual(2);

  await assertNoAxeViolations(page, 'learning hub light');
  await assertNoOverflowAcrossViewports(page, '/');
});

test('Python 课程：首屏可读、筛选播报、持久化、无障碍与多视口回流', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/python/');
  await expect(page.locator('[data-lp-advanced]')).toHaveJSProperty('open', false);
  await page.locator('[data-lp-advanced] > summary').click();
  await expect(page.locator('[data-lp-lesson-row]:visible')).toHaveCount(1);
  await page.locator('[data-lp-focus-toggle]').click();
  await expect(page.locator('.lp-nav a[aria-current="page"]')).toHaveText('Python');

  await expect(page.locator('[data-lp-week]')).toHaveCount(4);
  await expect(page.locator('[data-lp-lesson]')).toHaveCount(19);
  await expect(page.locator('[data-lp-q-card]')).toHaveCount(45);
  await expect(page.locator('.lp-milestone')).toHaveCount(4);
  await expect(page.locator('#out-of-scope')).toHaveCount(0);

  const pySideModules = await page.locator('.lp-sidebar a[href^="#py-mod-"]').allInnerTexts();
  expect(pySideModules.some((t) => t.includes('FastAPI'))).toBe(true);
  expect(pySideModules.some((t) => t.includes('动态对象模型'))).toBe(true);

  const legendDetails = page.locator('#label-legend');
  await expect(legendDetails).not.toHaveAttribute('open', '');
  await legendDetails.locator('summary').click();
  await expect(legendDetails).toHaveAttribute('open', '');
  await expect(page.locator('[data-lp-legend]')).toBeVisible();

  const pyText = await page.locator('body').innerText();
  expect(pyText).not.toMatch(SCHEDULE_RE);
  expect(pyText).not.toMatch(LEGACY_BADGE_RE);
  expect(pyText).not.toMatch(FORBIDDEN_COPY_RE);
  expect(pyText).toContain('掌握程度');
  expect(pyText).toContain('出现语境');
  expect(pyText).toContain('必会');
  expect(pyText).toContain('熟悉');
  expect(pyText).toContain('了解');
  expect(pyText).toContain('面试常问');
  expect(pyText).toContain('项目常见');
  expect(pyText).toContain('深入追问');
  expect(pyText).toContain('FastAPI');
  expect(pyText).toContain('free-threaded');
  expect(pyText).toContain('可选构建');
  expect(pyText).toContain('阻塞当前事件循环');
  expect(pyText).toContain('不代表任何特定公司的真题');
  expect(pyText).not.toMatch(/不编造|不承诺|固定排期/);
  expect(pyText).toContain('能讲、读、写');
  expect(pyText).toContain('能读、查文档改');
  expect(pyText).toContain('认得概念知道用途');
  await legendDetails.locator('summary').click();
  await expect(legendDetails).not.toHaveAttribute('open', '');

  await assertFirstScreenReadability(page, '/python/');

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('a[href="https://www.bilibili.com/video/BV1Jgf6YvE8e/"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://www.bilibili.com/video/BV1qW4y1a7fU/"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://www.bilibili.com/video/BV1zV2QBtE39/?p=4"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://www.nowcoder.com/discuss/402102118625148928"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://segmentfault.com/a/1190000046116752"]').first()).toBeVisible();
  await expect(page.locator('.lp-q-source-note a[href="#reference-index"]')).toBeVisible();
  await expect(page.locator('[data-lp-lesson-row="day-15"] pre.lp-code-block code').first()).toContainText('GET /orders/42');
  await assertNoRawBackticksOutsideCode(page, '/python/');

  const q1Details = page.locator('[data-lp-q-details="Q1"]');
  await expect(q1Details).not.toHaveAttribute('open', '');
  await q1Details.locator('summary').click();
  await expect(q1Details).toHaveAttribute('open', '');
  await expect(q1Details).toContainText('名字绑定到对象');
  await expect(q1Details).toContainText('追问：');

  const q2Summary = page.locator('[data-lp-q-details="Q2"] > summary');
  await q2Summary.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-lp-q-details="Q2"]')).toHaveAttribute('open', '');
  await expect(page.locator('#question-Q44 pre.lp-code-block code')).toContainText(
    'funcs = [lambda: i for i in range(3)]',
  );

  await page.locator('[data-lp-lesson="day-1"]').check();
  await page.locator('[data-lp-lesson="day-2"]').check();
  await page.locator('[data-lp-question="Q1"]').click();
  await expect(page.locator('[data-lp-lesson-stats]')).toContainText('2 / 19 项');
  await expect(page.locator('[data-lp-question-stats]')).toContainText('1 / 45 题');
  await expect(page.locator('[data-lp-week-progress="py-mod-1"]')).toHaveText('2 / 5 项');

  await page.reload();
  await expect(page.locator('[data-lp-lesson="day-1"]')).toBeChecked();
  await expect(page.locator('[data-lp-lesson="day-2"]')).toBeChecked();
  await expect(page.locator('[data-lp-question="Q1"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-lp-question="Q2"]').click();
  await page.locator('[data-lp-question="Q2"]').click();
  await expect(page.locator('[data-lp-question="Q2"]')).toHaveAttribute('aria-pressed', 'false');

  // Dual-dimension filtering with aria-live announcement & jump link recovery
  await expect(page.locator('[data-lp-q-count]')).toHaveAttribute('aria-live', 'polite');
  await page.locator('[data-lp-proficiency="必会"]').click();
  const mustCount = await page.locator('[data-lp-q-card]:visible').count();
  expect(mustCount).toBeGreaterThan(0);
  expect(mustCount).toBeLessThan(45);
  await expect(page.locator('[data-lp-status]')).toContainText(`当前显示 ${mustCount} / 45 题`);

  await page.locator('[data-lp-context="深入追问"]').click();
  const combinedCount = await page.locator('[data-lp-q-card]:visible').count();
  expect(combinedCount).toBeGreaterThan(0);
  expect(combinedCount).toBeLessThanOrEqual(mustCount);

  await page.locator('[data-lp-state="mastered"]').click();
  await expect(page.locator('[data-lp-q-empty]')).toBeVisible();

  await page.locator('[data-lp-topic-nav="day-1"]').click();
  await page.locator('#lesson-day-1 .lp-lesson-qs summary').click();
  await page.locator('[data-lp-jump-question="Q1"]').first().click();
  await expect(page.locator('[data-lp-q-card]:visible')).toHaveCount(45);
  await expect(page.locator('[data-lp-q-details="Q1"]')).toHaveAttribute('open', '');

  await assertNoAxeViolations(page, 'learning python light');
  await page.locator('[data-lp-theme-popover] > summary').click();
  await page.locator('[data-lp-theme="dark"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await assertNoAxeViolations(page, 'learning python dark');
  await page.locator('[data-lp-theme="light"]').click();
  await page.keyboard.press('Escape');
  await assertNoOverflowAcrossViewports(page, '/python/');
});

test('Go 课程：net/http 先于 Gin、首屏可读、筛选、无障碍与多视口回流', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/go/');
  await expect(page.locator('[data-lp-advanced]')).toHaveJSProperty('open', false);
  await page.locator('[data-lp-advanced] > summary').click();
  await expect(page.locator('[data-lp-lesson-row]:visible')).toHaveCount(1);
  await page.locator('[data-lp-focus-toggle]').click();
  await expect(page.locator('.lp-nav a[aria-current="page"]')).toHaveText('Go');
  await expect(page.locator('[data-lp-week]')).toHaveCount(4);
  await expect(page.locator('[data-lp-lesson]')).toHaveCount(18);
  await expect(page.locator('[data-lp-q-card]')).toHaveCount(36);
  await expect(page.locator('[data-lp-lesson-stats]')).toContainText('0 / 18 项');
  await expect(page.locator('#out-of-scope')).toHaveCount(0);

  const goSideModules = await page.locator('.lp-sidebar a[href^="#go-mod-"]').allInnerTexts();
  expect(goSideModules.some((t) => t.includes('net/http'))).toBe(true);
  expect(goSideModules.some((t) => t.includes('Gin'))).toBe(true);

  const goText = await page.locator('body').innerText();
  expect(goText).not.toMatch(SCHEDULE_RE);
  expect(goText).not.toMatch(LEGACY_BADGE_RE);
  expect(goText).not.toMatch(FORBIDDEN_COPY_RE);
  expect(goText).toContain('不代表任何特定公司的真题');
  expect(goText).not.toMatch(/不编造|不承诺|固定排期/);
  const goModuleTitles = await page.locator('.lp-week-title').allInnerTexts();
  const netHttpIndex = goModuleTitles.findIndex((t) => t.includes('net/http'));
  const ginIndex = goModuleTitles.findIndex((t) => t.includes('Gin'));
  expect(netHttpIndex).toBeGreaterThanOrEqual(0);
  expect(ginIndex).toBeGreaterThan(netHttpIndex);
  await expect(page.locator('#roadmap a[href="https://www.bilibili.com/video/BV1gf4y1r79E/?p=14"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://www.bilibili.com/video/BV1gJ411p7xC/?p=17"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://github.com/acrowise/GolangGuide"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://developer.cloud.tencent.com/article/1767995"]').first()).toBeVisible();
  await expect(page.locator('[data-lp-lesson-row="go-12"] .lp-example-caption').first()).toContainText('Go 1.22+');
  await expect(page.locator('#question-Q36 pre.lp-code-block code')).toContainText('var e *MyErr = nil');
  await assertNoRawBackticksOutsideCode(page, '/go/');
  await assertFirstScreenReadability(page, '/go/');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('[data-lp-proficiency="必会"]').click();
  const goMustCount = await page.locator('[data-lp-q-card]:visible').count();
  expect(goMustCount).toBeGreaterThan(0);
  expect(goMustCount).toBeLessThan(36);
  await page.locator('[data-lp-proficiency=""]').click();
  await expect(page.locator('[data-lp-q-card]:visible')).toHaveCount(36);

  await assertNoAxeViolations(page, 'learning go light');
  await page.locator('[data-lp-theme-popover] > summary').click();
  await page.locator('[data-lp-theme="dark"]').click();
  await assertNoAxeViolations(page, 'learning go dark');
  await page.locator('[data-lp-theme="light"]').click();
  await page.keyboard.press('Escape');
  await assertNoOverflowAcrossViewports(page, '/go/');
});

test('TypeScript 课程：HTML/CSS 前置、Vue/React 阅读模块、示例判空、无障碍与多视口回流', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/typescript/');
  await expect(page.locator('[data-lp-advanced]')).toHaveJSProperty('open', false);
  await page.locator('[data-lp-advanced] > summary').click();
  await expect(page.locator('[data-lp-lesson-row]:visible')).toHaveCount(1);
  await page.locator('[data-lp-focus-toggle]').click();
  await expect(page.locator('.lp-nav a[aria-current="page"]')).toHaveText('TypeScript');
  await expect(page.locator('[data-lp-week]')).toHaveCount(6);
  await expect(page.locator('[data-lp-lesson]')).toHaveCount(30);
  await expect(page.locator('[data-lp-q-card]')).toHaveCount(58);
  await expect(page.locator('[data-lp-lesson-stats]')).toContainText('0 / 30 项');
  await expect(page.locator('#out-of-scope')).toHaveCount(0);

  const tsSideModules = await page.locator('.lp-sidebar a[href^="#ts-mod-"]').allInnerTexts();
  expect(tsSideModules.some((t) => t.includes('HTML/CSS'))).toBe(true);
  expect(tsSideModules.some((t) => t.includes('TypeScript'))).toBe(true);
  expect(tsSideModules.some((t) => t.includes('Vue 3'))).toBe(true);
  expect(tsSideModules.some((t) => t.includes('React'))).toBe(true);
  expect(tsSideModules.some((t) => t.includes('AI 代码审阅'))).toBe(true);

  const tsText = await page.locator('body').innerText();
  expect(tsText).not.toMatch(SCHEDULE_RE);
  expect(tsText).not.toMatch(LEGACY_BADGE_RE);
  expect(tsText).not.toMatch(FORBIDDEN_COPY_RE);
  expect(tsText).toContain('不代表任何特定公司的真题');
  expect(tsText).not.toMatch(/不编造|不承诺|固定排期/);
  const tsModuleTitles = await page.locator('.lp-week-title').allInnerTexts();
  expect(tsModuleTitles[0]).toContain('HTML/CSS');
  expect(tsModuleTitles[3]).toContain('Vue 3');
  expect(tsModuleTitles[4]).toContain('React');
  expect(tsModuleTitles[5]).toContain('双框架对照');
  await expect(page.locator('a[href="https://www.bilibili.com/video/BV14J4114768/?p=45"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://www.bilibili.com/video/BV1ay4y1r78B/?p=17"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://www.bilibili.com/video/BV1Xy4y1v7S2/?p=21"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://cn.vuejs.org/guide/essentials/reactivity-fundamentals.html"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://zh-hans.react.dev/"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://segmentfault.com/a/1190000048128569"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://github.com/teamonn/interview-guide-for-FEE"]').first()).toBeVisible();
  await expect(page.locator('.lp-example-figure form')).toHaveCount(0);
  await expect(page.locator('[data-lp-lesson-row="ts-02"] pre.lp-code-block code').first()).toContainText('<form id="order-form"');
  await expect(page.locator('[data-lp-lesson-row="ts-05"] pre.lp-code-block code').first()).toContainText('if (!form || !input || !statusEl)');
  await expect(page.locator('[data-lp-lesson-row="ts-21"] pre.lp-code-block code').first()).toContainText('AbortController');
  await expect(page.locator('[data-lp-lesson-row="ts-25"] pre.lp-code-block code').first()).toContainText('AbortController');
  await expect(page.locator('#question-Q36 pre.lp-code-block code')).toContainText('as Order');
  await expect(page.locator('#question-Q45 pre.lp-code-block code')).toContainText('v-for');
  await expect(page.locator('#question-Q54 pre.lp-code-block code')).toContainText('items.push');
  await assertNoRawBackticksOutsideCode(page, '/typescript/');
  await assertFirstScreenReadability(page, '/typescript/');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('[data-lp-context="项目常见"]').click();
  const tsProjectCount = await page.locator('[data-lp-q-card]:visible').count();
  expect(tsProjectCount).toBeGreaterThan(0);
  expect(tsProjectCount).toBeLessThan(58);
  await page.locator('[data-lp-context=""]').click();
  await expect(page.locator('[data-lp-q-card]:visible')).toHaveCount(58);

  await assertNoAxeViolations(page, 'learning typescript light');
  await page.locator('[data-lp-theme-popover] > summary').click();
  await page.locator('[data-lp-theme="dark"]').click();
  await assertNoAxeViolations(page, 'learning typescript dark');
  await page.locator('[data-lp-theme="light"]').click();
  await page.keyboard.press('Escape');
  await assertNoOverflowAcrossViewports(page, '/typescript/');
});

test('跨课程独立清除与多标签页合并同步', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageA = await ctx.newPage();
  await pageA.goto('/python/#overview');
  await pageA.locator('[data-lp-lesson="day-1"]').check();
  await pageA.goto('/go/#overview');
  await pageA.locator('[data-lp-lesson="go-01"]').check();
  await expect(pageA.locator('[data-lp-lesson-stats]')).toContainText('1 / 18 项');

  await pageA.goto('/python/#overview');
  await expect(pageA.locator('[data-lp-lesson-stats]')).toContainText('1 / 19 项');

  pageA.once('dialog', async (dialog) => {
    expect(dialog.type()).toBe('confirm');
    await dialog.dismiss();
  });
  await pageA.locator('[data-lp-clear]').click();
  await expect(pageA.locator('[data-lp-lesson-stats]')).toContainText('1 / 19 项');

  pageA.once('dialog', async (dialog) => {
    expect(dialog.type()).toBe('confirm');
    await dialog.accept();
  });
  await pageA.locator('[data-lp-clear]').click();
  await expect(pageA.locator('[data-lp-lesson-stats]')).toContainText('0 / 19 项');
  await expect(pageA.locator('[data-lp-status]')).toContainText('已清除本机保存的');

  await pageA.goto('/go/#overview');
  await expect(pageA.locator('[data-lp-lesson-stats]')).toContainText('1 / 18 项');

  // 多标签页并发勾选合并与 storage 事件实时同步
  const tab1 = await ctx.newPage();
  const tab2 = await ctx.newPage();
  await tab1.goto('/python/#overview');
  await tab2.goto('/python/#overview');
  await tab1.locator('[data-lp-lesson="day-1"]').check();
  await expect(tab2.locator('[data-lp-lesson="day-1"]')).toBeChecked();
  await tab2.locator('#lesson-day-1 .lp-forward').click();
  await tab2.locator('[data-lp-lesson="day-2"]').check();
  await expect(tab1.locator('[data-lp-lesson="day-2"]')).toBeChecked();
  await expect(tab1.locator('[data-lp-lesson-stats]')).toContainText('2 / 19 项');
  await ctx.close();
});

test('存储损坏时暂停自动覆写，直到显式清除重置', async ({ browser }) => {
  const corruptCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const corruptPage = await corruptCtx.newPage();
  await corruptPage.goto('/python/#overview');
  await corruptPage.evaluate(() => {
    window.localStorage.setItem('ol:learn:python:v1', '{not-json');
  });
  await corruptPage.reload();
  await expect(corruptPage.locator('[data-lp-storage-alert]')).toContainText('已暂停自动写入');
  await corruptPage.locator('[data-lp-lesson="day-1"]').check();
  await expect(corruptPage.locator('[data-lp-lesson-stats]')).toContainText('1 / 19 项');
  await expect(corruptPage.locator('[data-lp-storage-alert]')).toContainText('不会覆盖原数据');
  expect(
    await corruptPage.evaluate(() => window.localStorage.getItem('ol:learn:python:v1')),
  ).toBe('{not-json');

  // 轻量同源总览页足够触发 storage 事件，无需重载整门课程大页。
  const externalCorruptWriter = await corruptCtx.newPage();
  await externalCorruptWriter.goto('/');
  await externalCorruptWriter.evaluate(() => {
    window.localStorage.setItem(
      'ol:learn:python:v1',
      JSON.stringify({ completedLessons: ['day-3'], masteredQuestions: [] }),
    );
  });
  await expect(corruptPage.locator('[data-lp-lesson="day-1"]')).toBeChecked();
  await expect(corruptPage.locator('[data-lp-lesson="day-3"]')).not.toBeChecked();
  await expect(corruptPage.locator('[data-lp-storage-alert]')).toContainText('不会覆盖原数据');
  await externalCorruptWriter.evaluate(() => {
    window.localStorage.removeItem('ol:learn:python:v1');
  });
  await expect(corruptPage.locator('[data-lp-lesson="day-1"]')).toBeChecked();
  await expect(corruptPage.locator('[data-lp-storage-alert]')).toContainText('不会覆盖原数据');
  await externalCorruptWriter.close();

  corruptPage.once('dialog', async (dialog) => {
    await dialog.accept();
  });
  await corruptPage.locator('[data-lp-clear]').click();
  await expect(corruptPage.locator('[data-lp-storage-alert]')).toBeHidden();
  await corruptPage.locator('#lesson-day-1 .lp-forward').click();
  await corruptPage.locator('[data-lp-lesson="day-2"]').check();
  await expect(corruptPage.locator('[data-lp-lesson-stats]')).toContainText('1 / 19 项');
  expect(
    await corruptPage.evaluate(() => {
      const raw = window.localStorage.getItem('ol:learn:python:v1');
      if (raw === null) throw new Error('missing saved progress');
      return JSON.parse(raw);
    }),
  ).toMatchObject({ completedLessons: ['day-2'] });
  await corruptCtx.close();
});

test('removeItem 失败与禁用 localStorage 时诚实告警且课程可读', async ({ browser }) => {
  const removeFailCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await removeFailCtx.addInitScript(() => {
    Storage.prototype.removeItem = function () {
      throw new DOMException('Remove blocked by test', 'SecurityError');
    };
  });
  const removeFailPage = await removeFailCtx.newPage();
  await removeFailPage.goto('/python/#overview');
  await removeFailPage.locator('[data-lp-lesson="day-1"]').check();
  removeFailPage.once('dialog', async (dialog) => {
    await dialog.accept();
  });
  await removeFailPage.locator('[data-lp-clear]').click();
  await expect(removeFailPage.locator('[data-lp-lesson-stats]')).toContainText('1 / 19 项');
  await expect(removeFailPage.locator('[data-lp-storage-alert]')).toContainText('清除本机存储失败');
  const failStatus = await removeFailPage.locator('[data-lp-status]').innerText();
  expect(failStatus).toContain('保留本次页面');
  expect(failStatus).not.toContain('已清除本机保存的');
  await removeFailCtx.close();

  const blockedCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await blockedCtx.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked by test', 'SecurityError');
      },
    });
  });
  const blockedPage = await blockedCtx.newPage();
  await blockedPage.goto('/python/#overview');
  await expect(blockedPage.locator('[data-lp-storage-alert]')).toBeVisible();
  await expect(blockedPage.locator('[data-lp-storage-alert]')).toHaveAttribute('role', 'alert');
  await expect(blockedPage.locator('[data-lp-q-card]')).toHaveCount(45);
  await blockedPage.locator('[data-lp-q-details="Q35"] > summary').click();
  await expect(blockedPage.locator('[data-lp-q-details="Q35"]')).toHaveAttribute('open', '');
  await blockedCtx.close();
});

test('无 JS 渐进增强与预览服务 HTTP 方法校验', async ({ browser, request }) => {
  // HTTP method handling on serve.ts
  const headRes = await request.head('/python/');
  expect(headRes.status()).toBe(200);
  expect((await headRes.body()).byteLength).toBe(0);

  const postRes = await request.post('/python/');
  expect(postRes.status()).toBe(405);
  expect(postRes.headers()['allow']).toBe('GET, HEAD');

  // No-JS progressive enhancement across all three courses
  const noJsCtx = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1280, height: 800 },
  });
  const noJsPage = await noJsCtx.newPage();
  for (const spec of [
    { url: '/python/', modules: 4, questions: 45 },
    { url: '/go/', modules: 4, questions: 36 },
    { url: '/typescript/', modules: 6, questions: 58 },
  ]) {
    await noJsPage.goto(spec.url);
    await expect(noJsPage.locator('[data-lp-week]')).toHaveCount(spec.modules);
    await expect(noJsPage.locator('[data-lp-q-card]')).toHaveCount(spec.questions);
    await expect(noJsPage.locator('#reference-index')).toHaveAttribute('open', '');
    await noJsPage.locator('.lp-q-source-note a[href="#reference-index"]').click();
    await expect(noJsPage.locator('#reference-index .lp-resource-list a').first()).toBeVisible();
    await noJsPage.locator('#label-legend > summary').click();
    await expect(noJsPage.locator('#label-legend')).toHaveAttribute('open', '');
    await noJsPage.locator('[data-lp-q-details="Q1"] > summary').click();
    await expect(noJsPage.locator('[data-lp-q-details="Q1"]')).toHaveAttribute('open', '');
  }
  await noJsCtx.close();
});

test('入门课按目录和前后节阅读，示例可复制，进度和原进阶课互不覆盖', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.goto('/python/');
  const first = page.locator('#basic-print');
  await first.locator('[data-lp-copy-code]').first().click();
  await expect(first.locator('[data-lp-copy-code]').first()).toHaveText('已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('print("茶")\nprint(12 * 2)');
  await first.locator('.lp-try summary').click();
  await expect(first.locator('.lp-try details p')).toContainText('引号');
  await first.locator('input[data-lp-basic-done]').check();
  await expect(page.locator('[data-lp-basic-stats]')).toHaveText('已学 1 / 21');
  await expect(page.locator('[data-lp-lesson-stats]')).toContainText('0 / 19 项');
  await page.locator('[data-lp-advanced] > summary').click();
  await page.locator('[data-lp-lesson="day-1"]').check();
  await expect(page.locator('[data-lp-lesson-stats]')).toContainText('1 / 19 项');
  await page.reload();
  await expect(page.locator('#basic-variables')).toBeVisible();
  await expect(page.locator('[data-lp-lesson="day-1"]')).toBeChecked();
  await page.locator('[data-lp-chapter="tuple"]').click();
  await expect(page.locator('#basic-tuple')).toBeVisible();
  await expect(page.locator('#basic-tuple code').first()).toContainText('name, price = item');
  await page.locator('#basic-tuple .lp-forward').click();
  await expect(page.locator('#basic-for .lp-trace tbody tr')).toHaveCount(3);
  await expect(page.locator('#basic-for .lp-trace tbody tr').last()).toContainText('35');
  await expect(page.locator('[data-lp-chapter="for"]')).toHaveAttribute('aria-current', 'step');
  await page.goBack();
  await expect(page.locator('[data-lp-basic]:visible')).toHaveAttribute('id', 'basic-tuple');
  await page.reload();
  await expect(page.locator('#basic-tuple h2')).toBeInViewport();
  await page.locator('#basic-tuple input[data-lp-basic-done]').check();
  await expect(page.locator('[data-lp-basic-stats]')).toContainText('2 / 21');
  await page.locator('[data-lp-chapter="if"]').click();
  await expect(page.locator('#basic-if .astro-code').first()).toContainText('>=');
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      loaded: Array.from(document.fonts).some((font) => font.family === 'JetBrains Mono' && font.status === 'loaded'),
      code: ['#basic-if .line span', '#basic-if p code', '#basic-if .lp-result pre', '#roadmap pre code', '#questions pre code'].map((selector) => {
        const style = getComputedStyle(document.querySelector(selector)!);
        return { selector, family: style.fontFamily, features: style.fontFeatureSettings };
      }),
    };
  });
  expect(fonts.loaded).toBe(true);
  for (const { selector, family, features } of fonts.code) {
    if (selector.startsWith('#basic-')) expect(family).toMatch(/^"JetBrains Mono"/);
    else expect(family).toMatch(/^"?SFMono-Regular/);
    expect(features).toContain('"calt" 0');
  }
  await page.locator('.lp-quick-nav [href="#roadmap"]').click();
  await expect(page.locator('#roadmap-heading')).toBeInViewport();
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('[data-lp-clear]').click();
  await expect(page.locator('[data-lp-basic-stats]')).toHaveText('已学 0 / 21');
  await expect(page.locator('[data-lp-lesson="day-1"]')).not.toBeChecked();
});

test('点视频才加载，同页分屏、下一节换分集、窄屏和进阶课仍可对照', async ({ page, context }) => {
  // 外部站点不属于本地测试契约。用固定响应核对嵌入地址、分集和页面布局。
  const requested: string[] = [];
  await page.route('https://player.bilibili.com/**', async (route) => {
    const url = new URL(route.request().url());
    const part = url.searchParams.get('p');
    requested.push(url.searchParams.get('bvid') + '/' + part);
    await route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<p>分集 ${part}</p>` });
  });
  await page.goto('/python/#basic-tuple');
  const player = page.locator('[data-lp-player]');
  await expect(player).toBeHidden();
  expect(requested).toEqual([]);
  await page.locator('#basic-tuple [data-lp-video]').click();
  await expect(player).toBeInViewport();
  await expect(page.frameLocator('iframe').locator('p')).toHaveText('分集 68');
  expect(context.pages()).toHaveLength(1);
  await expect(page).toHaveURL(/\/python\/#basic-tuple$/);
  await expect(page.locator('#basic-tuple .lp-sample').first()).toBeInViewport();
  const videoRect = await player.boundingBox();
  const codeRect = await page.locator('#basic-tuple .lp-sample').first().boundingBox();
  expect(videoRect!.x).toBeGreaterThan(codeRect!.x + codeRect!.width);
  expect(Math.abs(videoRect!.width - codeRect!.width)).toBeLessThan(3);
  await page.locator('#basic-tuple .lp-forward').click();
  await expect(page.locator('#basic-for h2')).toBeInViewport();
  await expect(page.frameLocator('iframe').locator('p')).toHaveText('分集 20');
  await expect(player.locator('iframe')).toHaveCount(1);
  expect(requested).toEqual(['BV1qW4y1a7fU/68', 'BV1Jgf6YvE8e/20']);
  await expect(player.locator('[data-lp-source]')).toHaveAttribute('href', /BV1Jgf6YvE8e\/\?p=20$/);
  await page.locator('#basic-for .lp-try').scrollIntoViewIfNeeded();
  await expect(player).toBeInViewport({ ratio: 1 });
  await page.locator('[data-lp-close-player]').click();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('#basic-for')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#basic-for [data-lp-video]').click();
  await expect(player).toBeInViewport({ ratio: 1 });
  const title = await page.locator('#basic-for h2').boundingBox();
  const mobileVideo = await player.boundingBox();
  expect(title!.y).toBeGreaterThanOrEqual(mobileVideo!.y + mobileVideo!.height - 1);
  await expect(page.locator('#basic-for .lp-sample code').first()).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(player).toBeHidden();
  await page.locator('.lp-quick-nav [href="#roadmap"]').click();
  await page.locator('#roadmap [data-lp-video]').first().click();
  await expect(page.frameLocator('iframe').locator('p')).toHaveText('分集 8');
  expect(context.pages()).toHaveLength(1);
  await page.locator('[data-lp-close-player]').click();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('进阶课按节阅读，勾选不自动翻页，练习、返回和刷新保留上下文', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.goto('/');
  await page.locator('[data-lp-course-card="python"] a[href$="#roadmap"]').click();
  const visible = page.locator('[data-lp-lesson-row]:visible');
  const first = page.locator('#lesson-day-1');
  await expect(visible).toHaveCount(1);
  await expect(first.locator('h4')).toBeInViewport();
  await first.locator('input').check();
  await expect(visible).toHaveAttribute('id', 'lesson-day-1');
  await expect(page.locator('[data-lp-next-link]')).toHaveAttribute('href', '#lesson-day-2');
  await page.reload();
  await expect(visible).toHaveAttribute('id', 'lesson-day-2');
  await visible.locator('.lp-forward').click();
  const discount = page.locator('#lesson-day-3');
  await expect(discount.locator('h4')).toBeInViewport();
  await expect(discount.locator('.lp-result pre').first()).toHaveText('0c\nnone');
  await expect(discount.locator('tbody tr').first().locator('td')).toHaveText(['0', '否，继续格式化', '0c']);
  await expect(discount.locator('tbody tr').nth(1).locator('td')).toHaveText(['None', '是，直接返回', 'none']);
  await discount.locator('[data-lp-copy-code]').first().click();
  await expect(discount.locator('[data-lp-copy-code]').first()).toHaveText('已复制');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('if cents is None:');
  expect(copied).not.toContain('运行结果');
  await discount.getByText('核对答案与原因').click();
  await expect(discount.locator('.lp-try details[open] p')).toContainText('5c');
  await discount.locator('.lp-lesson-qs summary').click();
  await expect(discount.locator('.lp-q-prompt')).toContainText('None');
  await expect(page.locator('#question-Q10 details')).not.toHaveAttribute('open', '');
  await discount.locator('[data-lp-jump-question="Q10"]').click();
  await expect(page.locator('#question-Q10')).toBeInViewport();
  await page.locator('#question-Q10 [data-lp-return-lesson]').click();
  await expect(discount.locator('h4')).toBeInViewport();
  await expect(discount.locator('.lp-try details[open] p')).toBeVisible();
  await page.locator('[data-lp-topic-nav="day-15"]').click();
  await expect(visible).toHaveAttribute('id', 'lesson-day-15');
  await expect(visible.locator('.lp-effect').first()).toContainText('422');
  await page.goBack();
  await expect(visible).toHaveAttribute('id', 'lesson-day-3');
  await page.locator('[data-lp-focus-toggle]').click();
  await expect(visible).toHaveCount(19);
  await page.locator('[data-lp-focus-toggle]').click();
  await expect(visible).toHaveAttribute('id', 'lesson-day-3');
});

test('三门进阶课支持模块直达、跨模块翻页和窄屏选课，无多余对照和页面横滚', async ({ page }) => {
  for (const [language, moduleId, lesson, previous] of [
    ['python', 'py-mod-2', 'day-8', 'day-5'],
    ['go', 'go-mod-3', 'go-12', 'go-11'],
    ['typescript', 'ts-mod-5', 'ts-23', 'ts-22'],
  ] as const) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/' + language + '/#' + moduleId);
    const row = page.locator('[data-lp-lesson-row]:visible');
    await expect(row).toHaveAttribute('id', 'lesson-' + lesson);
    await expect(row.locator('h4')).toBeInViewport();
    await expect(page.locator('[data-lp-advanced]')).not.toContainText(/\bJava\b/);
    await row.locator('.lp-page-turn a').first().click();
    await expect(row).toHaveAttribute('id', 'lesson-' + previous);
    await expect(page.locator('.lp-milestone:visible')).toHaveCount(1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[data-lp-topic-picker]').selectOption('lesson-' + lesson);
    await expect(row.locator('h4')).toBeInViewport();
    await expect(row.locator('.lp-sample pre code').first()).toBeInViewport();
    await expect(row.locator('.lp-sample pre').first()).toHaveCSS('font-size', '13.5px');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
});

test('进阶视频随翻页和选课切换，用户主动播放后保持同页分屏', async ({ page, context }) => {
  await page.route('https://player.bilibili.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>video</p>' }));
  await page.goto('/python/#lesson-day-3');
  const frame = page.locator('[data-lp-player] iframe');
  await expect(frame).toHaveCount(0);
  await expect(page.locator('#basic-print .astro-code').first()).toHaveCSS('font-size', '14.4px');
  await expect(page.locator('#lesson-day-3 .astro-code').first()).toHaveCSS('font-size', '14.4px');
  await page.locator('#lesson-day-3 [data-lp-video]').click();
  await expect(frame).toHaveAttribute('src', /BV1Jgf6YvE8e&p=15&/);
  const code = await page.locator('#lesson-day-3 .lp-sample').first().boundingBox();
  const player = await frame.boundingBox();
  expect(player!.x).toBeGreaterThan(code!.x + code!.width);
  expect(Math.abs(player!.width - code!.width)).toBeLessThan(3);
  await page.locator('#lesson-day-3 .lp-forward').click();
  await expect(frame).toHaveAttribute('src', /BV1Jgf6YvE8e&p=23&/);
  await page.locator('[data-lp-topic-picker]').selectOption('lesson-day-8');
  await expect(frame).toHaveAttribute('src', /BV1P14y1U7uv&p=77&/);
  await expect(page.locator('#lesson-day-8 h4')).toBeInViewport();
  await expect(page.locator('iframe')).toHaveCount(1);
  expect(context.pages()).toHaveLength(1);
  await page.keyboard.press('Escape');
  await expect(frame).toHaveCount(0);
  await expect(page.locator('#lesson-day-8 .lp-sample').first()).toBeInViewport();
});

test('深度交互：判题、沙盒隔离与重置、预览、搜索与键盘翻页及零 CSP 违规', async ({ page }) => {
  await page.addInitScript(() => {
    const violations: string[] = [];
    (window as unknown as { __cspViolations: string[] }).__cspViolations = violations;
    document.addEventListener('securitypolicyviolation', (event) => {
      violations.push(`${event.violatedDirective}: ${event.blockedURI}`);
    });
  });
  await page.route('https://player.bilibili.com/**', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<p>mock-video</p>' }));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/typescript/#basic-if');

  // 1. JS isolated sandbox runner: normal run, runtime error, syntax error, </script> escape, reset
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.locator('#basic-if [data-lp-run-toggle]').first().click();
  const editor = page.locator('#basic-if [data-lp-runner-code]').first();
  const execBtn = page.locator('#basic-if [data-lp-runner-exec]').first();
  const resetBtn = page.locator('#basic-if [data-lp-runner-reset]').first();
  const output = page.locator('#basic-if [data-lp-runner-output]').first();

  await editor.fill('const total = 30\nlet fee = total >= 30 ? 0 : 5\nconsole.log(total + fee)');
  await execBtn.click();
  await expect(output).toHaveText('30');

  await editor.fill('throw new Error("boom-test")');
  await execBtn.click();
  await expect(output).toHaveAttribute('data-state', 'error');
  await expect(output).toContainText('boom-test');

  await editor.fill('const broken = (');
  await execBtn.click();
  await expect(output).toHaveAttribute('data-state', 'error');
  await expect(output).toContainText('SyntaxError');

  const payload = '</script><img src=x onerror="window.__xss=1">';
  await editor.fill(`console.log(${JSON.stringify(payload)})`);
  await execBtn.click();
  await expect(output).toHaveAttribute('data-state', 'ok');
  await expect(output).toHaveText(payload);
  expect(await page.evaluate(() => (window as unknown as { __xss?: unknown }).__xss)).toBeUndefined();

  await resetBtn.click();
  await expect(output).toHaveText('已恢复默认代码，点击「运行」查看输出。');
  await page.locator('#basic-if [data-lp-run-toggle]').first().click();

  // 2. Interactive choice & predict checks
  const choiceCard = page.locator('#basic-if [data-lp-check-kind="choice"]').first();
  await choiceCard.locator('[data-lp-check-opt="NaN"]').click();
  await expect(choiceCard.locator('[data-lp-check-feedback]')).toContainText('正确');

  const predictCard = page.locator('#basic-if [data-lp-check-kind="predict"]').first();
  await predictCard.locator('[data-lp-check-input]').fill('0');
  await predictCard.locator('button[type="submit"]').click();
  await expect(predictCard.locator('[data-lp-check-feedback]')).toContainText('不一致');
  await predictCard.locator('[data-lp-check-input]').fill('2');
  await predictCard.locator('button[type="submit"]').click();
  await expect(predictCard.locator('[data-lp-check-feedback]')).toContainText('一致');

  // 3. Video split-screen collapses contents drawer; search empty, >12 hint, and Escape precedence
  await page.locator('#basic-if [data-lp-video]').click();
  const player = page.locator('[data-lp-player]');
  await expect(player).toBeVisible();
  const contents = page.locator('[data-lp-contents]');
  await expect(contents).not.toHaveAttribute('open', '');
  await contents.locator(':scope > summary').click();

  const search = page.locator('[data-lp-search]');
  const results = page.locator('[data-lp-search-results]');
  await search.fill('不存在的xyzzy词条');
  await expect(results).toBeVisible();
  await expect(results).toContainText('没有找到匹配的章节或题目。');

  await search.fill('订单');
  await expect(results).toContainText(/还有 \d+ 条匹配/);

  await search.focus();
  await page.keyboard.press('Escape');
  await expect(search).toHaveValue('');
  await expect(results).toBeHidden();
  await expect(player).toBeVisible();

  await page.locator('#basic-if-heading').focus();
  await page.keyboard.press('Escape');
  await expect(player).toBeHidden();

  // 4. Search jump to TS-01 and HTML/CSS preview (sandbox="" zero script, zero CSP violations)
  await search.fill('TS-01');
  await results.locator('a').first().click();
  await expect(page.locator('#lesson-ts-01')).toBeVisible();

  await page.locator('#lesson-ts-01 [data-lp-preview-toggle]').first().click();
  const previewFrame = page.locator('#lesson-ts-01 [data-lp-preview-box] iframe').first();
  await expect(previewFrame).toHaveAttribute('sandbox', '');
  await expect(page.frameLocator('#lesson-ts-01 [data-lp-preview-box] iframe').locator('h1')).toContainText('订单查询');

  // 5. Scrolling to top of open advanced section does not flip hidden basic chapter on ArrowRight
  await page.evaluate(() => {
    const adv = document.querySelector('[data-lp-advanced]') as HTMLDetailsElement;
    window.scrollTo(0, Math.max(0, adv.getBoundingClientRect().top + window.scrollY - 120));
  });
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#lesson-ts-01$/);

  // 6. Hash navigation back to #basic-if (no reload) then ArrowRight flips chapter
  await page.evaluate(() => {
    window.location.hash = '#basic-if';
  });
  await page.locator('h2#basic-if-heading').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#basic-switch$/);

  expect(
    await page.evaluate(() => (window as unknown as { __cspViolations: string[] }).__cspViolations),
    '不应触发任何 CSP 违规',
  ).toEqual([]);
});
