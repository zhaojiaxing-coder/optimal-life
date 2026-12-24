import assert from 'node:assert/strict';
import { rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { listLibraryWorks, loadSourceDirectory } from '@private/catalog-query';
import { formatDisplayHtml } from '@/lib/display-html';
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
