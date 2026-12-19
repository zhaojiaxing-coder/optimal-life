import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isReadableRevision, resolveRevisedLead } from '@private/revision';
import { localDay } from '@server/library/work-queries';
import { importFolder } from '@server/storage/import';
import { issue, work } from '@server/library/work-queries';
import { buildWorkMarkdown, createTempLibrary } from '../helpers/fixtures';
import { seedFutureRevision, seedRevisionIssue2 } from '../helpers/private-fixtures';

const { temp, root, db, cleanup } = await createTempLibrary({ prefix: 'optimal-revision-unit-' });
try {
  const today = localDay();
  const { leadSlug } = await seedRevisionIssue2(temp, root, db, today);

  const resolvedIssue2 = issue(db, 2)!;
  assert.equal(resolveRevisedLead(db, resolvedIssue2, today), undefined);
  await seedFutureRevision(temp, root, db, leadSlug);
  assert.equal(resolveRevisedLead(db, resolvedIssue2, today), undefined);

  // Non-ready status in DB -> must NOT activate.
  const draftId = db
    .prepare('SELECT id FROM versions WHERE slug=? AND version=?')
    .get(leadSlug, '1.5') as { id: number };
  const draftData = JSON.parse(
    String(
      (db.prepare('SELECT data FROM versions WHERE id=?').get(draftId.id) as { data: string }).data,
    ),
  );
  draftData.publishedAt = today;
  draftData.status = 'draft';
  db.prepare('UPDATE versions SET data=? WHERE id=?').run(JSON.stringify(draftData), draftId.id);
  assert.equal(resolveRevisedLead(db, resolvedIssue2, today), undefined);

  // A new version pinned in another issue's slots must NOT pose as an unissued revision.
  const issue1Lead = issue(db, 1)!.lead.work.data;
  const laterIssueDir = join(temp, 'later-check');
  mkdirSync(join(laterIssueDir, 'works'), { recursive: true });
  writeFileSync(
    join(laterIssueDir, 'works/issued-elsewhere.md'),
    buildWorkMarkdown({
      slug: issue1Lead.slug,
      version: '9.0',
      title: '已发到别期的版本',
      deck: '此版本将模拟已发到另一期 slots 中。',
      author: '测试作者',
      topic: issue1Lead.topic,
      publishedAt: today,
      readingMinutes: 5,
      body: '一段满足最小字数要求的正文内容，用于验证已发到其他期次的版本不会冒充当期未发修订版。',
    }),
  );
  await importFolder(db, root, laterIssueDir);
  const tempCheckVersionId = (
    db
      .prepare('SELECT id FROM versions WHERE slug=? AND version=?')
      .get(issue1Lead.slug, '9.0') as { id: number }
  ).id;
  db.prepare('INSERT INTO slots(number, position, id) VALUES(?,?,?)').run(
    2,
    'artWork',
    tempCheckVersionId,
  );
  assert.equal(resolveRevisedLead(db, issue(db, 1)!, today), undefined);
  db.prepare('DELETE FROM slots WHERE number=2 AND position=?').run('artWork');

  // Ready & released revision v2.0 activates while Issue 2 keeps pinnedVersion 1.0.
  const rev2Dir = join(temp, 'rev2');
  mkdirSync(join(rev2Dir, 'works'), { recursive: true });
  writeFileSync(
    join(rev2Dir, 'works/lead-v2.md'),
    buildWorkMarkdown({
      slug: leadSlug,
      version: '2.0',
      title: '街角座椅的真实观察（修订版一）',
      deck: '核实原始记录后重写的导语：人们挪动椅子只差十厘米。',
      author: '修订作者乙',
      topic: '公共空间',
      publishedAt: today,
      readingMinutes: 8,
      body: `核对一手田野笔记后重写的第一段正文，纠正文风与细节，并补充必要的观察语境与具体比较对象。\n\n## 修订后的第二章\n\n展开连续三周的实地观测结果与适用条件，说明为何此前导语判断失真。`,
    }),
  );
  await importFolder(db, root, rev2Dir);
  const revised = resolveRevisedLead(db, resolvedIssue2, today);
  assert.equal(revised?.data.version, '2.0');
  assert.equal(issue(db, 2)!.lead.pinnedVersion, '1.0');

  const currentWork = work(db, leadSlug)!;
  assert.equal(isReadableRevision(currentWork, '1.0', today), true);
  assert.equal(isReadableRevision(currentWork, '2.0', today), false);
} finally {
  cleanup();
}
