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
      const r = a.getBoundingClientRect();
      return {
        text: a.textContent?.trim() ?? '',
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
  const desktopFirstTopic = await page.locator('[data-lp-lesson-row] .lp-lesson-title').first().boundingBox();
  expect(desktopFirstTopic, `first topic missing on ${routeLabel}`).not.toBeNull();
  expect(
    desktopFirstTopic!.y + desktopFirstTopic!.height,
    `first topic title should be visible in desktop first screen on ${routeLabel}`,
  ).toBeLessThanOrEqual(900);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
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
        !parent.closest('code, pre, script, style') &&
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
  expect(hubText).toContain('Java');

  const cardMetrics = await page.locator('[data-lp-course-card]').evaluateAll((cards) =>
    cards.map((card) => {
      const stats = card.querySelector('.lp-course-card-stats')?.getBoundingClientRect();
      const cta = card.querySelector('.lp-course-card-cta')?.getBoundingClientRect();
      return { statsTop: stats?.top ?? 0, ctaBottom: cta?.bottom ?? 0 };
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
  await expect(page.locator('[data-lp-lesson-row="day-15"] pre.lp-code-block code')).toContainText('GET /orders/42');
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
  await expect(page.locator('a[href="https://www.bilibili.com/video/BV1gf4y1r79E/?p=14"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://www.bilibili.com/video/BV1gJ411p7xC/?p=17"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://github.com/acrowise/GolangGuide"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://developer.cloud.tencent.com/article/1767995"]').first()).toBeVisible();
  await expect(page.locator('[data-lp-lesson-row="go-12"] .lp-example-caption')).toContainText('Go 1.22+');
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
  await expect(page.locator('[data-lp-lesson-row="ts-02"] pre.lp-code-block code')).toContainText('<form id="order-form"');
  await expect(page.locator('[data-lp-lesson-row="ts-05"] pre.lp-code-block code')).toContainText('if (!form || !input || !statusEl)');
  await expect(page.locator('[data-lp-lesson-row="ts-21"] pre.lp-code-block code')).toContainText('AbortController');
  await expect(page.locator('[data-lp-lesson-row="ts-25"] pre.lp-code-block code')).toContainText('AbortController');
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

test('跨课程独立清除、多标签页合并同步与存储异常处理', async ({ browser }) => {
  // 1. 跨课程独立清除
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageA = await ctx.newPage();
  await pageA.goto('/python/');
  await pageA.locator('[data-lp-lesson="day-1"]').check();
  await pageA.goto('/go/');
  await pageA.locator('[data-lp-lesson="go-01"]').check();
  await expect(pageA.locator('[data-lp-lesson-stats]')).toContainText('1 / 18 项');

  await pageA.goto('/python/');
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

  await pageA.goto('/go/');
  await expect(pageA.locator('[data-lp-lesson-stats]')).toContainText('1 / 18 项');

  // 2. 多标签页并发勾选合并与 storage 事件实时同步
  const tab1 = await ctx.newPage();
  const tab2 = await ctx.newPage();
  await tab1.goto('/python/');
  await tab2.goto('/python/');
  await tab1.locator('[data-lp-lesson="day-1"]').check();
  await expect(tab2.locator('[data-lp-lesson="day-1"]')).toBeChecked();
  await tab2.locator('[data-lp-lesson="day-2"]').check();
  await expect(tab1.locator('[data-lp-lesson="day-2"]')).toBeChecked();
  await expect(tab1.locator('[data-lp-lesson-stats]')).toContainText('2 / 19 项');
  await ctx.close();

  // 3. 存储数据损坏时暂停自动覆写，直到用户显式清除重置
  const corruptCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const corruptPage = await corruptCtx.newPage();
  await corruptPage.goto('/python/');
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

  const externalCorruptWriter = await corruptCtx.newPage();
  await externalCorruptWriter.goto('/python/');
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
  await corruptPage.locator('[data-lp-lesson="day-2"]').check();
  await expect(corruptPage.locator('[data-lp-lesson-stats]')).toContainText('1 / 19 项');
  expect(
    await corruptPage.evaluate(() => JSON.parse(window.localStorage.getItem('ol:learn:python:v1') ?? '{}')),
  ).toMatchObject({ completedLessons: ['day-2'] });
  await corruptCtx.close();

  // 4. removeItem 抛出异常时保留当前页面勾选并诚实播报
  const removeFailCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await removeFailCtx.addInitScript(() => {
    Storage.prototype.removeItem = function () {
      throw new DOMException('Remove blocked by test', 'SecurityError');
    };
  });
  const removeFailPage = await removeFailCtx.newPage();
  await removeFailPage.goto('/python/');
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

  // 5. localStorage 完全禁用时展示可访问告警且课程可读
  const blockedCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await blockedCtx.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked by test', 'SecurityError');
      },
    });
  });
  const blockedPage = await blockedCtx.newPage();
  await blockedPage.goto('/python/');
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
