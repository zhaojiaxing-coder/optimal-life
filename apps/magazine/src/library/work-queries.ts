import { resolveIssue } from '@/lib/content';
import type { IssueData, WorkFrontmatter } from '@/lib/schemas';
import type { DB } from '@server/storage/database';

export function localDay(date = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0');
  return [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('-');
}

// Keep import order among released revisions. A future import must not mask an older one.
export const releasedIds = `SELECT slug,max(id) AS id FROM versions
  WHERE json_extract(data,'$.status')='ready' AND json_extract(data,'$.publishedAt')<=?
  GROUP BY slug`;

export interface StoredWork {
  data: WorkFrontmatter;
  html: string;
  headings: Array<{ slug: string; text: string; depth: number }>;
}
export function work(db: DB, slug: string, version?: string): StoredWork | undefined {
  const row =
    version === undefined
      ? db
          .prepare(
            'SELECT data,html,headings FROM current JOIN versions USING(id,slug) WHERE slug=?',
          )
          .get(slug)
      : db
          .prepare('SELECT data,html,headings FROM versions WHERE slug=? AND version=?')
          .get(slug, version);
  if (!row) return;
  return {
    data: JSON.parse(String(row.data)),
    html: String(row.html),
    headings: JSON.parse(String(row.headings)),
  };
}

export function readableWork(db: DB, slug: string, version?: string, day = localDay()) {
  if (version !== undefined) {
    const entry = work(db, slug, version);
    if (entry?.data.status === 'ready' && entry.data.publishedAt <= day) return entry;
    return;
  }
  const row = db.prepare(`SELECT version FROM versions JOIN (${releasedIds}) USING(slug,id)
    WHERE slug=?`).get(day, slug);
  if (row) return work(db, slug, String(row.version));
}

export function issue(db: DB, number?: number) {
  const row =
    number === undefined
      ? db.prepare('SELECT data FROM issues ORDER BY number DESC LIMIT 1').get()
      : db.prepare('SELECT data FROM issues WHERE number=?').get(number);
  if (!row) return;
  const item: IssueData = JSON.parse(String(row.data));
  const entries = db
    .prepare('SELECT data FROM versions JOIN slots USING(id) WHERE number=?')
    .all(item.issueNumber);
  return resolveIssue(
    item,
    entries.map((e) => ({ data: JSON.parse(String(e.data)) })),
  );
}
