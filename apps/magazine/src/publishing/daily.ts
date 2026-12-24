import {
  issueDataSchema,
  workFrontmatterSchema,
  type IssueData,
  type WorkFrontmatter,
} from '@/lib/schemas';
import { type DB, transaction, checkMedia } from '@server/storage/database';
import { insertIssue } from '@server/storage/import';
import { assessWork } from '@server/publishing/reading-length';
import { listOverriddenEditions } from '@server/publishing/edition';
import { localDay, releasedIds } from '@server/library/work-queries';

const labels = {
  leadWork: '本期主文',
  knowledgeWork: '生活',
  discoveryWork: '见闻',
  artWork: '欣赏',
};
type Slot = keyof typeof labels;
function slot(key: Slot, work?: WorkFrontmatter) {
  if (work) return { slug: work.slug, version: work.version, sectionLabel: labels[key] };
}

function select(db: DB, root: string, day: string) {
  const picks: Partial<Record<Slot, WorkFrontmatter>> = {};
  const skipped: string[] = [];
  const shorts = new Map<Slot, WorkFrontmatter>();
  const replacements = new Set(listOverriddenEditions(db, { root, day })
    .flatMap(({ resolved }) => resolved.orderedSlots.map(({ work }) => work.data.slug)));
  let leads = 0;
  // An updated version of an issued work does not count as a new article.
  const rows = db.prepare(`
    SELECT v.id,v.slug,v.data,v.html FROM (${releasedIds}) c JOIN versions v ON v.id=c.id
    WHERE json_extract(v.data,'$.dailySlot') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM versions old JOIN slots s ON old.id=s.id WHERE old.slug=v.slug)
    ORDER BY v.id`);
  const indexed = db.prepare(`
    SELECT count(*) AS total, count(search.rowid) AS indexed
    FROM sections LEFT JOIN search ON search.rowid=sections.rowid WHERE sections.id=?`);
  for (const row of rows.iterate(day)) {
    if (replacements.has(String(row.slug))) continue;
    try {
      const data = workFrontmatterSchema.parse(JSON.parse(String(row.data)));
      const key = data.dailySlot;
      if (!key || data.status !== 'ready' || data.publishedAt > day) continue;
      if (key !== 'leadWork' && picks[key]) continue;
      const counts = indexed.get(row.id!);
      if (!counts?.total || counts.total !== counts.indexed) throw new Error('索引不完整');
      checkMedia(db, root, Number(row.id));
      const depth = assessWork(data, String(row.html));
      if (depth.reason) throw new Error(depth.reason);
      if (depth.short) {
        if (!shorts.has(key)) shorts.set(key, data);
        continue;
      }
      if (key === 'leadWork') leads++;
      picks[key] ??= data;
    } catch (error) {
      skipped.push(
        String(row.slug) + ' · ' + (error instanceof Error ? error.message : String(error)),
      );
    }
  }
  // Fill at most one vacant secondary slot after all full-length candidates.
  for (const [key, data] of shorts) {
    if (picks[key]) continue;
    picks[key] = data;
    break;
  }
  return { picks, leads, skipped };
}

// A single writer decides the issue number, pins versions and commits the whole issue.
// A plan is never a visible row. Retrying after a crash reads the committed issue or rebuilds.
export function daily(db: DB, root: string, now = new Date(), preview = false) {
  const day = localDay(now);
  const run = () => {
    const existing = db.prepare('SELECT data FROM issues WHERE day=?').get(day);
    if (existing)
      return {
        state: 'issued',
        item: JSON.parse(String(existing.data)) as IssueData,
        leads: 0,
        skipped: [] as string[],
      };
    const latest = db.prepare('SELECT max(number) AS number,max(day) AS day FROM issues').get();
    const { picks, leads, skipped } = select(db, root, day);
    if (latest?.day && String(latest.day) > day) throw new Error('已有更晚的期次，请核对本机日期');
    if (!picks.leadWork) return { state: 'waiting', leads, skipped, item: undefined };
    const number = Number(latest?.number ?? 0) + 1;
    const item = issueDataSchema.parse({
      issueNumber: number,
      issueCode: '第 ' + String(number).padStart(2, '0') + ' 期',
      plannedDate: day,
      issuedAt: day,
      status: 'issued',
      themeTitle: picks.leadWork.topic,
      editorialNote:
        picks.leadWork.dailyIntro || picks.leadWork.questions[0] || picks.leadWork.deck,
      leadWork: slot('leadWork', picks.leadWork),
      knowledgeWork: slot('knowledgeWork', picks.knowledgeWork),
      discoveryWork: slot('discoveryWork', picks.discoveryWork),
      artWork: slot('artWork', picks.artWork),
    });
    if (!preview) insertIssue(db, root, item);
    return {
      state: preview ? 'preview' : 'published',
      item,
      leads: preview ? leads : leads - 1,
      skipped,
    };
  };
  return transaction(db, run, preview ? 'DEFERRED' : 'IMMEDIATE');
}
