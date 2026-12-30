import assert from 'node:assert/strict';
import { readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { listLibraryWorks, loadSourceDirectory, readShelfIndex } from '@private/catalog-query';
import { formatDisplayHtml } from '@/lib/display-html';
import { effectiveVisibleCharsFromHtml } from '@server/publishing/reading-length';
import { hash } from '@server/sources/service';
import { localDay } from '@server/library/work-queries';
import { createTempLibrary } from '../helpers/fixtures';
import { seedLibrarySourcesFixture, seedLibraryWorksFixture } from '../helpers/private-fixtures';

const { temp, root, db, cleanup } = await createTempLibrary({ prefix: 'optimal-library-unit-' });
try {
  const today = localDay();
  const { expectedWorkCount } = await seedLibraryWorksFixture(temp, root, db, today);

  const listed = listLibraryWorks(db, today, root);
  const listedSlugs = listed.map((w) => w.slug);
  assert.equal(listedSlugs.length, expectedWorkCount);
  assert.equal(listedSlugs.includes('old-short'), false);
  assert.equal(listed.every((w) => w.readingMinutes >= 7), true);
  assert.equal(listedSlugs.includes('tomato-chilling-comparison'), false);
  assert.equal(listedSlugs.includes('reserve-alpha'), true);
  assert.equal(listedSlugs.includes('reserve-beta'), true);
  assert.equal(listedSlugs.includes('reserve-gamma'), true);
  assert.equal(listedSlugs.includes('revised-library-item'), true);
  assert.equal(listedSlugs.includes('future-library-item'), false);
  assert.equal(listedSlugs.includes('draft-library-item'), false);
  assert.equal(listedSlugs.filter((s) => s === 'revised-library-item').length, 1);
  assert.equal(listed.find((w) => w.slug === 'revised-library-item')?.title, '修订新版唯一成稿');
  assert.ok(listedSlugs.indexOf('reserve-gamma') < listedSlugs.indexOf('reserve-beta'));
  assert.ok(listedSlugs.indexOf('reserve-beta') < listedSlugs.indexOf('revised-library-item'));
  assert.ok(listedSlugs.indexOf('revised-library-item') < listedSlugs.indexOf('reserve-alpha'));

  assert.equal(loadSourceDirectory({ root }).available, false);

  const { indexFile, writeValidIndex } = seedLibrarySourcesFixture(root);

  const escapedIndex = join(temp, 'escaped-index.json');
  writeFileSync(escapedIndex, JSON.stringify({ articles: [] }));
  symlinkSync(escapedIndex, indexFile);
  assert.equal(loadSourceDirectory({ root }).available, false);
  rmSync(indexFile, { force: true });

  writeFileSync(indexFile, '{bad-json');
  assert.equal(loadSourceDirectory({ root }).available, false);

  writeValidIndex();
  const srcDir = loadSourceDirectory({ root });
  assert.equal(srcDir.available, true);
  assert.equal(srcDir.totalCount, 4);
  assert.equal(srcDir.offlineCount, 2);
  assert.equal(srcDir.skippedCount, 6);
  assert.deepEqual(
    srcDir.groups.map((g) => g.topic),
    ['金融', '股票', '基金', 'AI'],
  );
  assert.equal(JSON.stringify(srcDir).includes('UNEXPECTED_RAW_BODY_MUST_NOT_APPEAR'), false);

  // readShelfIndex cache: mutation-safe, picks up snapshot edits and symlink swaps immediately.
  const shelfFirst = readShelfIndex(root);
  const firstDigest = shelfFirst.articles[0]!.digest;
  const firstTitle = shelfFirst.articles[0]!.title;
  const firstCount = shelfFirst.articles.length;
  shelfFirst.articles[0]!.title = 'MUTATED_BY_CALLER';
  shelfFirst.articles.length = 0;
  shelfFirst.latest.push('https://example.com/mutated');
  const shelfSecond = readShelfIndex(root);
  assert.equal(shelfSecond.articles.length, firstCount);
  assert.equal(shelfSecond.articles[0]!.title, firstTitle);
  assert.equal(shelfSecond.latest.includes('https://example.com/mutated'), false);

  const indexData = JSON.parse(readFileSync(indexFile, 'utf8')) as {
    articles: Array<{ digest: string; url: string }>;
  };
  const targetMeta = indexData.articles.find((a) => a.digest === firstDigest)!;
  const snapshotPath = join(root, 'editorial', 'sources', `${hash(targetMeta.url)}.json`);
  const originalSnapshot = readFileSync(snapshotPath, 'utf8');
  const parsedSnapshot = JSON.parse(originalSnapshot);
  parsedSnapshot.failure = 'temporary fetch failure';
  writeFileSync(snapshotPath, JSON.stringify(parsedSnapshot));
  const shelfAfterEdit = readShelfIndex(root);
  assert.equal(shelfAfterEdit.articles.find((a) => a.digest === firstDigest)?.stale, true);

  const escapedSnapshot = join(temp, 'escaped-snapshot.json');
  writeFileSync(escapedSnapshot, originalSnapshot);
  rmSync(snapshotPath, { force: true });
  symlinkSync(escapedSnapshot, snapshotPath);
  const shelfAfterSymlink = readShelfIndex(root);
  assert.equal(shelfAfterSymlink.articles.some((a) => a.digest === firstDigest), false);
  rmSync(snapshotPath, { force: true });
  writeFileSync(snapshotPath, originalSnapshot);
  const restoredArticle = readShelfIndex(root).articles.find((a) => a.digest === firstDigest);
  assert.ok(restoredArticle);
  assert.equal(Boolean(restoredArticle.stale), false);

  // effectiveVisibleCharsFromHtml cache returns consistent counts and distinguishes HTML content.
  const htmlA = '<p>' + '测'.repeat(500) + '</p>';
  const htmlB = '<p>' + '测'.repeat(620) + '</p>';
  assert.equal(effectiveVisibleCharsFromHtml(htmlA), 500);
  assert.equal(effectiveVisibleCharsFromHtml(htmlA), 500);
  assert.equal(effectiveVisibleCharsFromHtml(htmlB), 620);

  // listLibraryWorks single-SQL query reflects DB updates immediately without stale cache.
  const targetSlug = 'reserve-alpha';
  const row = db
    .prepare('SELECT id, data FROM versions WHERE slug=? ORDER BY id DESC LIMIT 1')
    .get(targetSlug) as { id: number; data: string };
  const rowData = JSON.parse(row.data);
  const updatedTitle = '单次查询实时可见标题';
  db.prepare('UPDATE versions SET data=? WHERE id=?').run(
    JSON.stringify({ ...rowData, title: updatedTitle }),
    row.id,
  );
  assert.equal(listLibraryWorks(db, today, root).find((w) => w.slug === targetSlug)?.title, updatedTitle);
  db.prepare('UPDATE versions SET data=? WHERE id=?').run(row.data, row.id);

  // formatDisplayHtml skips code/pre/kbd/samp/script/style/textarea and tags/comments
  assert.equal(
    formatDisplayHtml(
      '<p data-x="a>b">测试**重点**与<code>foo**bar**baz</code>还有<kbd>**k**</kbd>、<samp>**s**</samp>和<!-- **c** -->以及**另一处**。</p><pre>**nope**</pre>',
    ),
    '<p data-x="a>b">测试<strong>重点</strong>与<code>foo**bar**baz</code>还有<kbd>**k**</kbd>、<samp>**s**</samp>和<!-- **c** -->以及<strong>另一处</strong>。</p><pre>**nope**</pre>',
  );
} finally {
  cleanup();
}
