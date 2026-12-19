import assert from 'node:assert/strict';
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  listOverriddenEditions,
  parseIssueNumber,
  readEdition,
  resolveEdition,
} from '@server/publishing/edition';
import { daily } from '@server/publishing/daily';
import { localDay } from '@server/library/work-queries';
import { restore, snapshot } from '@server/storage/archive';
import { openLibrary } from '@server/storage/database';
import { importFolder, indexWork } from '@server/storage/import';
import { issue } from '@server/library/work-queries';
import { search, rebuild } from '@server/search/search';
import { createTempLibrary, buildWorkMarkdown } from '../helpers/fixtures';
import { seedEditionFixture } from '../helpers/private-fixtures';

const { temp, root, db, cleanup } = await createTempLibrary({ prefix: 'optimal-edition-unit-' });
try {
  const today = localDay();
  const {
    oldLeadSlug,
    newLeadSlug,
    newKnowSlug,
    newDiscSlug,
    newArtSlug,
    futureSlug,
    draftSlug,
    validOverride,
    editionsDir,
    editionFile,
  } = await seedEditionFixture(temp, root, db, today);

  const beforeIssues = db.prepare('SELECT number, day, data FROM issues ORDER BY number').all();
  const beforeSlots = db
    .prepare('SELECT number, position, id FROM slots ORDER BY number, position')
    .all();

  const baseResolved2 = issue(db, 2)!;

  assert.equal(parseIssueNumber('../2'), undefined);
  assert.equal(parseIssueNumber('0'), undefined);
  assert.equal(parseIssueNumber('-2'), undefined);
  assert.equal(parseIssueNumber('2.5'), undefined);
  assert.equal(parseIssueNumber('abc'), undefined);
  assert.equal(parseIssueNumber('2'), 2);

  assert.equal(resolveEdition(db, baseResolved2, { root, day: today }).isOverridden, false);

  mkdirSync(editionsDir, { recursive: true });

  writeFileSync(editionFile, '{broken json');
  assert.equal(resolveEdition(db, baseResolved2, { root, day: today }).isOverridden, false);

  const invalidCases: Array<[string, Record<string, unknown>]> = [
    ['wrong issueNumber', { ...validOverride, issueNumber: 3 }],
    ['wrong issueCode', { ...validOverride, issueCode: '第 99 期' }],
    ['wrong plannedDate', { ...validOverride, plannedDate: '2025-01-01' }],
    ['wrong issuedAt', { ...validOverride, issuedAt: '2025-01-01' }],
    ['non-issued status', { ...validOverride, status: 'planned' }],
    [
      'duplicate slug across slots',
      {
        ...validOverride,
        knowledgeWork: { slug: newLeadSlug, version: '1.0', sectionLabel: '生活' },
      },
    ],
    [
      'missing work slug',
      {
        ...validOverride,
        artWork: { slug: 'does-not-exist', version: '1.0', sectionLabel: '欣赏' },
      },
    ],
    [
      'unmatched explicit version',
      {
        ...validOverride,
        leadWork: { slug: newLeadSlug, version: '9.9', sectionLabel: '本期主文' },
      },
    ],
    [
      'non-ready work status',
      {
        ...validOverride,
        discoveryWork: { slug: draftSlug, version: '1.0', sectionLabel: '见闻' },
      },
    ],
    [
      'future publishedAt work',
      {
        ...validOverride,
        artWork: { slug: futureSlug, version: '1.0', sectionLabel: '欣赏' },
      },
    ],
  ];
  for (const [label, payload] of invalidCases) {
    writeFileSync(editionFile, JSON.stringify(payload));
    const res = resolveEdition(db, baseResolved2, { root, day: today });
    assert.equal(res.isOverridden, false, `expected fallback for ${label}`);
    assert.equal(
      res.resolved.lead.work.data.slug,
      oldLeadSlug,
      `expected original lead for ${label}`,
    );
  }

  const outsideJson = join(temp, 'escaped.json');
  writeFileSync(outsideJson, JSON.stringify(validOverride));
  rmSync(editionFile, { force: true });
  symlinkSync(outsideJson, editionFile);
  assert.equal(resolveEdition(db, baseResolved2, { root, day: today }).isOverridden, false);
  rmSync(editionFile, { force: true });

  writeFileSync(editionFile, JSON.stringify(validOverride));
  const okEdition = readEdition(db, 2, { root, day: today })!;
  assert.equal(okEdition.isOverridden, true);
  assert.deepEqual(
    okEdition.resolved.orderedSlots.map((s) => s.work.data.slug),
    [newLeadSlug, newKnowSlug, newDiscSlug, newArtSlug],
  );
  assert.equal(okEdition.original.lead.work.data.slug, oldLeadSlug);
  assert.deepEqual(
    listOverriddenEditions(db, { root, day: today }).map((e) => e.resolved.issue.issueNumber),
    [2],
  );

  assert.deepEqual(
    db.prepare('SELECT number, day, data FROM issues ORDER BY number').all(),
    beforeIssues,
  );
  assert.deepEqual(
    db.prepare('SELECT number, position, id FROM slots ORDER BY number, position').all(),
    beforeSlots,
  );
} finally {
  cleanup();
}

// A replacement is already on the reader's front page, even before the next daily run.
const standalone = await createTempLibrary({ prefix: 'edition-recovery-', seed: false });
try {
  const { root, db, temp } = standalone;
  const now = new Date(2026, 2, 10, 12);
  const tomorrow = new Date(2026, 2, 11, 12);
  for (const [version, publishedAt] of [['1.0', '2026-03-10'], ['2.0', '2026-03-11']] as const) {
    const dir = join(temp, version);
    mkdirSync(join(dir, 'works'), { recursive: true });
    for (const slug of ['first', 'replacement']) {
      writeFileSync(join(dir, 'works', slug + '.md'), buildWorkMarkdown({
        slug, version, title: slug + version, deck: '归鸟', topic: '观察', readingMinutes: 7,
        publishedAt, dailySlot: 'leadWork', body: '湖边的鸟。',
      }));
    }
    await importFolder(db, root, dir);
  }
  rebuild(db, indexWork);
  assert.equal(search(db, 'first1.0', localDay(now)).length, 1);
  assert.equal(search(db, 'first2.0', localDay(now)).length, 0);
  assert.equal(search(db, 'first2.0', localDay(tomorrow)).length, 1);
  const item = daily(db, root, now).item!;
  assert.equal(item.leadWork.version, '1.0');
  const dir = join(root, 'editorial/editions');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, '1.json');
  const overlay = { ...item, leadWork: { ...item.leadWork, slug: 'replacement' } };
  writeFileSync(file, JSON.stringify(overlay));
  assert.equal(daily(db, root, tomorrow, true).state, 'waiting');
  const snap = await snapshot(root, join(temp, 'backup'));
  writeFileSync(file, '{}');
  assert.equal(daily(db, root, tomorrow, true).item?.leadWork.slug, 'replacement');
  const target = join(temp, 'restored');
  await restore(snap, target);
  const copy = openLibrary(target);
  try {
    const edition = readEdition(copy, 1, { root: target })!;
    assert.equal(edition.original.issue.leadWork.slug, 'first');
    assert.equal(edition.resolved.issue.leadWork.slug, 'replacement');
  } finally {
    copy.close();
  }
  writeFileSync(join(snap, 'editions.json'), '{}');
  await assert.rejects(restore(snap, join(temp, 'damaged')), /摘要/);
} finally {
  standalone.cleanup();
}
