import assert from 'node:assert/strict';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  unlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { openLibrary, objectFile, outside, digest, openStudy } from '@server/storage/database';
import { importFolder, indexWork } from '@server/storage/import';
import { issue, work } from '@server/library/work-queries';
import { search, rebuild, findExcerptStart } from '@server/search/search';
import { snapshot, restore, verify, exportLibrary, exportStudy } from '@server/storage/archive';

// system-research B1–B4 and storage-research §5
const tmp = mkdtempSync(join(tmpdir(), 'optimal-test-'));
const root = join(tmp, 'private');
const input = join(tmp, 'input');
const slug = 'tomato-chilling-comparison';
try {
  assert.throws(() => outside('apps/magazine/sites/demo/content'), /仓库/);
  const brokenLink = join(tmp, 'broken-to-repo');
  symlinkSync(join(process.cwd(), 'nonexistent-inside-repo'), brokenLink);
  assert.throws(() => outside(join(brokenLink, 'nested/data')), /仓库/);
  const prevCwd = process.cwd();
  try {
    process.chdir(tmpdir());
    assert.throws(() => outside(join(prevCwd, 'apps/magazine/sites/demo/content')), /仓库/);
    assert.throws(() => outside(join(brokenLink, 'nested/data')), /仓库/);
  } finally {
    process.chdir(prevCwd);
  }
  const cycleA = join(tmp, 'cycle-a');
  const cycleB = join(tmp, 'cycle-b');
  symlinkSync(cycleB, cycleA);
  symlinkSync(cycleA, cycleB);
  assert.throws(() => outside(join(cycleA, 'x')), /循环|符号链接/);
  const db = openLibrary(root, true);
  openStudy(root, true).close();
  assert.equal(issue(db), undefined);
  cpSync('apps/magazine/sites/demo/content', input, { recursive: true });
  cpSync('apps/magazine/sites/demo/public/images', join(input, 'images'), { recursive: true });
  const img = join(input, 'images/tomato-borough-market.jpg');
  const original = readFileSync(img);
  unlinkSync(img);
  await assert.rejects(importFolder(db, root, input), /tomato-borough/);
  assert.equal(issue(db), undefined);
  writeFileSync(img, original);
  const run = () =>
    promisify(execFile)(process.execPath, ['--import', 'tsx', 'apps/magazine/cli/library.ts', 'import', input], {
      env: { ...process.env, OPTIMAL_LIFE_HOME: root },
    });
  await Promise.all([run(), run()]);
  assert.deepEqual(verify(root), { versions: 4, issues: 1, objects: 8 });
  for (const q of ['番茄', '西红柿', '比较对象', '冷藏', '2016', '番茄放冰箱会不会不好吃', '茄']) {
    assert.deepEqual(
      search(db, q).map((item) => item.slug),
      [slug],
      q,
    );
  }
  assert.equal(search(db, '仅在书房出现').length, 0);
  assert.ok(search(db, '比较对象').some((r) => r.anchor));
  const file = join(input, 'works', slug + '.md');
  const raw = readFileSync(file, 'utf8');
  writeFileSync(file, raw + '\n修改同一版本');
  await assert.rejects(importFolder(db, root, input), /冲突/);
  const v2 =
    raw.replace('version: "1.0"', 'version: "2.0"') +
    '\n\n## 新章节\n\n仓外特有短语\n\n![市场](/images/tomato-borough-market.jpg)';
  writeFileSync(file, v2);
  const json = join(input, 'issues/issue-01.json');
  const second = {
    ...JSON.parse(readFileSync(json, 'utf8')),
    issueNumber: 2,
    issueCode: '第 02 期',
  };
  second.leadWork.version = '2.0';
  writeFileSync(json, JSON.stringify(second));
  await assert.rejects(importFolder(db, root, input), /冲突/);
  assert.equal(work(db, slug)?.data.version, '1.0');
  assert.equal(search(db, '仓外特有短语').length, 0);
  second.plannedDate = second.issuedAt = '2026-12-17';
  writeFileSync(json, JSON.stringify(second));
  await importFolder(db, root, input);
  await importFolder(db, root, input);
  assert.equal(issue(db, 1)?.lead.work.data.version, '1.0');
  assert.equal(issue(db)?.lead.work.data.version, '2.0');
  assert.equal(search(db, '仓外特有短语').length, 1);
  assert.equal(search(db, '番茄').length, 1);
  await importFolder(db, root, process.cwd(), true);
  assert.equal(work(db, slug)?.data.version, '2.0');
  assert.equal(db.prepare('SELECT count(*) n FROM refs WHERE src LIKE ?').get('%borough%')?.n, 2);
  db.exec('DROP TABLE search');
  assert.throws(() => search(db, '番茄'));
  rebuild(db, indexWork);
  assert.equal(search(db, '仓外特有短语').length, 1);
  assert.equal(search(db, '番茄').length, 1);
  const study = openStudy(root);
  study.prepare('INSERT INTO favorites(slug) VALUES(?)').run(slug);
  study.close();
  db.close();
  const backup = join(tmp, 'backup');
  const copy = join(tmp, 'copy');
  const first = await snapshot(root, backup);
  const next = await snapshot(root, backup);
  assert.notEqual(first, next);
  await restore(first, copy);
  await assert.rejects(restore(first, copy));
  assert.deepEqual(verify(copy), { versions: 5, issues: 2, objects: 8 });
  writeFileSync(join(next, 'study.sqlite'), 'damaged');
  await assert.rejects(restore(next, join(tmp, 'damaged')), /摘要/);
  const recovered = openStudy(copy);
  assert.ok(recovered.prepare('select * from favorites where slug=?').get(slug));
  recovered.close();
  const personal = join(tmp, 'personal');
  await exportStudy(copy, personal);
  assert.equal(
    JSON.parse(readFileSync(join(personal, 'study.json'), 'utf8')).favorites[0].slug,
    slug,
  );
  await assert.rejects(snapshot(root, join(root, 'backup')));
  const exported = join(tmp, 'exported');
  await exportLibrary(copy, exported);
  const clean = join(tmp, 'clean');
  const other = openLibrary(clean, true);
  await importFolder(other, clean, exported);
  assert.equal(issue(other, 1)?.lead.work.data.version, '1.0');
  assert.equal(work(other, slug)?.data.version, '2.0');
  assert.equal(search(other, '仓外特有短语').length, 1);
  other.close();
  const obj = objectFile(root, digest(original));
  writeFileSync(obj, 'broken');
  assert.throws(() => verify(root));
  await assert.rejects(snapshot(root, backup));
  assert.equal(verify(copy).objects, 8);
  const spacedRaw = '　　  \n\n  前言内容　\u3000　这里包含   多个空格   以及偏移测试词，用于验证摘要截取位置准确无误。';
  const start = findExcerptStart(spacedRaw, '偏移测试词');
  assert.ok(spacedRaw.slice(start, start + 110).includes('偏移测试词'));
  // 索引接受整串归一化和最多 120 个字符的查询，摘要仍须包含对应原文。
  const decomposed = 'Cafe\u0301 黎明';
  const longPhrase = '完整关键词'.repeat(24);
  const excerptCases = [
    { raw: decomposed, query: 'Café 黎明' },
    { raw: 'ΣΟΣ', query: 'σος' },
    { raw: '한글', query: '한글' },
    { raw: longPhrase, query: longPhrase },
    { raw: 'ＦＴＳ　　原文', query: 'fts 原文' },
    { raw: '👩🏽‍💻 排版', query: '👩🏽‍💻 排版' },
  ];
  const offsetDir = join(tmp, 'offset');
  mkdirSync(join(offsetDir, 'works'), { recursive: true });
  writeFileSync(
    join(offsetDir, 'works/offset.md'),
    readFileSync('apps/magazine/sites/demo/content/works/morning-route-two-streets.md', 'utf8')
      .replace('slug: morning-route-two-streets', 'slug: offset-test')
      .replace(/relatedWorks:[\s\S]*?(?=^[a-zA-Z])/m, 'relatedWorks: []\n') +
      '\n\n## 偏移章节\n\n' +
      spacedRaw +
      excerptCases.map(({ raw }, i) =>
        '\n\n## 样例' + i + '\n\n' + '前'.repeat(160) + '🌻' + '文'.repeat(24) + raw + '后'.repeat(160)
      ).join('') +
      '\n\n## 边界\n\n' + '首'.repeat(160) + '尾端测试' + '末'.repeat(80) + '🌻',
  );
  const offsetDb = openLibrary(clean);
  await importFolder(offsetDb, clean, offsetDir);
  const offsetHits = search(offsetDb, '偏移测试词');
  assert.equal(offsetHits.length, 1);
  assert.ok(offsetHits[0]!.excerpt.includes('偏移测试词'));
  for (const { raw, query } of excerptCases) {
    const hits = search(offsetDb, query);
    assert.equal(hits.length, 1, query);
    assert.ok(hits[0]!.excerpt.includes(raw), query);
    assert.doesNotMatch(hits[0]!.excerpt, /[\uD800-\uDFFF]/u, query);
  }
  assert.doesNotMatch(search(offsetDb, '尾端测试')[0]!.excerpt, /[\uD800-\uDFFF]/u);
  assert.ok(search(offsetDb, '🌻')[0]!.excerpt.includes('🌻'));
  assert.equal(search(offsetDb, longPhrase + '长').length, 0);
  offsetDb.close();
  console.log('仓外边界、缺图、并发导入、版本冲突回滚、中文找回、备份还原与迁出通过');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
