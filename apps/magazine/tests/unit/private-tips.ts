import assert from 'node:assert/strict';
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildTipSearchText, parseTipLevel } from '@/lib/tips-schema';
import { loadTipsCatalog } from '@server/library/tips';

const temp = mkdtempSync(path.join(tmpdir(), 'optimal-tips-unit-'));
try {
  const root = path.join(temp, 'home');
  const tipsDir = path.join(root, 'editorial', 'tips');

  // Missing directory gracefully degrades.
  assert.deepEqual(loadTipsCatalog({ root }), {
    available: false,
    categories: [],
    totalCount: 0,
    skippedCount: 0,
  });

  mkdirSync(tipsDir, { recursive: true });

  // Symlink escape is rejected and counted as skipped.
  const escaped = path.join(temp, 'escaped.json');
  writeFileSync(
    escaped,
    JSON.stringify({
      slug: 'escaped',
      category: '越界',
      order: 1,
      description: '不应加载',
      tips: [
        {
          id: 'escaped-tip',
          title: '越界条目',
          level: 'consensus',
          action: '不该被读取',
          why: '测试',
          scope: '测试',
          sources: [
            {
              region: 'cn',
              authority: '测试机构',
              title: '测试页',
              url: 'https://example.com/a',
              verifiedAt: '2026-12-24',
            },
          ],
        },
      ],
    }),
  );
  symlinkSync(escaped, path.join(tipsDir, '01-escaped.json'));

  // Malformed JSON and invalid URL protocol are skipped safely.
  writeFileSync(path.join(tipsDir, '02-broken.json'), '{bad-json');
  writeFileSync(
    path.join(tipsDir, '03-bad-url.json'),
    JSON.stringify({
      slug: 'bad-url',
      category: '非法协议',
      order: 2,
      description: '测试',
      tips: [
        {
          id: 'bad-url-tip',
          title: '非法协议',
          level: 'red_line',
          action: '忽略',
          why: '测试',
          scope: '测试',
          sources: [
            {
              region: 'cn',
              authority: '测试机构',
              title: 'XSS',
              url: 'javascript:alert(1)',
              verifiedAt: '2026-12-24',
            },
          ],
        },
      ],
    }),
  );

  // Lexicographically earlier filename has higher `order` (2); later filename has lower `order` (1).
  // Order-priority deduplication must ensure lower `order` wins for duplicate tip IDs and slugs.
  const secondPath = path.join(tipsDir, 'a-second.json');
  writeFileSync(
    secondPath,
    JSON.stringify({
      slug: 'diet',
      category: '饮食与精力',
      order: 2,
      description: '高频饮食规则',
      tips: [
        {
          id: 'oil-rotation',
          title: '食用油轮换',
          level: 'consensus',
          action: '每日 25-30g，常换品种',
          avoid: '别只看烟点',
          why: '脂肪酸构成不同',
          scope: '健康成年人',
          divergence: '行业实验室测试提示烟点不等于热稳定性',
          tags: ['食用油', '烟点'],
          sources: [
            {
              region: 'cn',
              authority: '中国营养学会',
              title: '膳食指南 2022',
              url: 'http://dg.cnsoc.org/article/04/ApX3_ozGTmSoqQaFFh5z_Q.html',
              verifiedAt: '2026-12-24',
            },
          ],
        },
        {
          id: 'dup-id',
          title: '低优先级重复条目应被过滤',
          level: 'consensus',
          action: '忽略',
          why: '测试',
          scope: '测试',
          sources: [
            {
              region: 'intl',
              authority: 'WHO',
              title: 'WHO',
              url: 'https://www.who.int/',
              verifiedAt: '2026-12-20',
            },
          ],
        },
      ],
    }),
  );

  const firstContent = JSON.stringify({
    slug: 'skincare',
    category: '护肤与形象',
    order: 1,
    description: '日常理容',
    tips: [
      {
        id: 'dup-id',
        title: '保留高优先级首条',
        level: 'red_line',
        action: '保留',
        why: '测试 order 优先于文件名',
        scope: '测试',
        sources: [
          {
            region: 'cn',
            authority: 'NMPA',
            title: '公告',
            url: 'https://www.nmpa.gov.cn/',
            verifiedAt: '2026-12-24',
            effectiveNote: '2028-01-01 实施',
          },
        ],
      },
    ],
  });
  const firstPath = path.join(tipsDir, 'z-first.json');
  writeFileSync(firstPath, firstContent);

  const catalog = loadTipsCatalog({ root });
  assert.equal(catalog.available, true);
  assert.deepEqual(
    catalog.categories.map((c) => c.slug),
    ['skincare', 'diet'],
  );
  assert.equal(catalog.totalCount, 2);
  assert.equal(catalog.skippedCount, 4); // escaped + broken + bad-url + duplicate dup-id
  assert.equal(catalog.latestVerifiedAt, '2026-12-24');
  assert.equal(catalog.categories[0]?.tips[0]?.title, '保留高优先级首条');
  assert.equal(parseTipLevel('red_line'), 'red_line');
  assert.equal(parseTipLevel('invalid'), undefined);

  const oilTip = catalog.categories[1]!.tips[0]!;
  const haystack = buildTipSearchText('饮食与精力', oilTip);
  assert.equal(haystack.includes('中国营养学会'), true);
  assert.equal(haystack.includes('烟点'), true);

  // Cache mutation safety: mutating returned arrays/objects must not leak into subsequent calls.
  catalog.categories[0]!.tips[0]!.title = 'MUTATED_TITLE';
  catalog.categories[0]!.tips[0]!.tags.push('MUTATED_TAG');
  catalog.categories[0]!.tips[0]!.sources[0]!.title = 'MUTATED_SOURCE';
  catalog.categories.push({
    slug: 'fake',
    category: '伪造',
    order: 99,
    description: '伪造',
    tips: [],
  });
  const cachedAgain = loadTipsCatalog({ root });
  assert.deepEqual(
    cachedAgain.categories.map((c) => c.slug),
    ['skincare', 'diet'],
  );
  assert.equal(cachedAgain.categories[0]?.tips[0]?.title, '保留高优先级首条');
  assert.deepEqual(cachedAgain.categories[0]?.tips[0]?.tags, []);
  assert.equal(cachedAgain.categories[0]?.tips[0]?.sources[0]?.title, '公告');

  // Immediate cache invalidation on file edit.
  const updatedFirstContent = firstContent.replace('保留高优先级首条', '已更新的高优先级首条标题');
  writeFileSync(firstPath, updatedFirstContent);
  const afterEdit = loadTipsCatalog({ root });
  assert.equal(afterEdit.categories[0]?.tips[0]?.title, '已更新的高优先级首条标题');

  // Immediate cache invalidation on adding a new JSON file.
  const addedPath = path.join(tipsDir, 'c-sleep.json');
  writeFileSync(
    addedPath,
    JSON.stringify({
      slug: 'sleep',
      category: '睡眠节律',
      order: 3,
      description: '作息',
      tips: [
        {
          id: 'sleep-schedule',
          title: '固定起床时间',
          level: 'consensus',
          action: '周末也保持相近起床时间',
          why: '稳定昼夜节律',
          scope: '一般成年人',
          sources: [
            {
              region: 'intl',
              authority: 'CDC',
              title: 'About Sleep',
              url: 'https://www.cdc.gov/sleep/about/',
              verifiedAt: '2026-12-28',
            },
          ],
        },
      ],
    }),
  );
  const afterAdd = loadTipsCatalog({ root });
  assert.deepEqual(
    afterAdd.categories.map((c) => c.slug),
    ['skincare', 'diet', 'sleep'],
  );
  assert.equal(afterAdd.totalCount, 3);
  assert.equal(afterAdd.latestVerifiedAt, '2026-12-28');

  // Immediate cache invalidation when a valid file is replaced by a symlink.
  unlinkSync(firstPath);
  symlinkSync(escaped, firstPath);
  const afterSymlink = loadTipsCatalog({ root });
  assert.deepEqual(
    afterSymlink.categories.map((c) => c.slug),
    ['diet', 'sleep'],
  );
  // With z-first rejected, diet's `dup-id` is no longer shadowed.
  assert.deepEqual(
    afterSymlink.categories[0]?.tips.map((t) => t.id),
    ['oil-rotation', 'dup-id'],
  );
  assert.equal(afterSymlink.totalCount, 3);
  assert.equal(afterSymlink.skippedCount, 4); // escaped + broken + bad-url + symlinked z-first

  // Restore original file and confirm clean reload.
  unlinkSync(firstPath);
  writeFileSync(firstPath, firstContent);
  const afterRestore = loadTipsCatalog({ root });
  assert.deepEqual(
    afterRestore.categories.map((c) => c.slug),
    ['skincare', 'diet', 'sleep'],
  );
  assert.equal(afterRestore.categories[0]?.tips[0]?.title, '保留高优先级首条');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
