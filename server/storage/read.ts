import { resolveIssue } from '@/lib/content';
import type { IssueData, WorkFrontmatter } from '@/lib/schemas';
import { type DB, indexSchema, transaction } from './database';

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

// Encode adjacent character pairs, including punctuation. MATCH sees only safe ASCII tokens.
export const normalize = (s: string) =>
  s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();

/** Map a normalized search match back to a raw character offset for excerpt slicing. */
export function findExcerptStart(raw: string, normalizedQuery: string): number {
  if (!normalizedQuery) return 0;
  let normStr = '';
  const rawOffsets: number[] = [];
  let inSpace = false;
  let hasStarted = false;

  for (let i = 0; i < raw.length; ) {
    const cp = raw.codePointAt(i)!;
    const step = cp > 0xffff ? 2 : 1;
    const part = raw.slice(i, i + step).normalize('NFKC').toLowerCase();
    for (const ch of part) {
      if (/\s/.test(ch)) {
        if (hasStarted && !inSpace) {
          normStr += ' ';
          rawOffsets.push(i);
          inSpace = true;
        }
      } else {
        hasStarted = true;
        inSpace = false;
        normStr += ch;
        for (let u = 0; u < ch.length; u++) rawOffsets.push(i);
      }
    }
    i += step;
  }

  if (normStr.endsWith(' ')) {
    normStr = normStr.slice(0, -1);
    rawOffsets.pop();
  }

  const hit = normStr.indexOf(normalizedQuery);
  return hit === -1 ? 0 : Math.max(0, (rawOffsets[hit] ?? 0) - 25);
}

export function tokens(text: string) {
  const points = Array.from(normalize(text), (c) => c.codePointAt(0)!.toString(16));
  return points
    .slice(1)
    .map((p, i) => points[i] + 'z' + p)
    .join(' ');
}
export function search(db: DB, query: string, day = localDay()) {
  const q = normalize(query);
  if (!q || q.length > 120) return [];
  const phrase = tokens(q);
  const where = phrase ? 'search MATCH ?' : 'instr(lower(excerpt),?)>0';
  const rows = db
    .prepare(
      `WITH hits AS (
    SELECT slug,field,anchor,excerpt,json_extract(data,'$.title') AS title,
    row_number() OVER(PARTITION BY slug ORDER BY
      CASE field WHEN '正文' THEN 0 WHEN '标题' THEN 1 ELSE 2 END, sections.rowid) AS n
    FROM search JOIN sections ON sections.rowid=search.rowid JOIN (${releasedIds}) USING(id) JOIN versions USING(slug,id)
    WHERE ${where})
    SELECT * FROM hits WHERE n=1 ORDER BY title,slug LIMIT 100`,
    )
    .all(day, phrase ? '"' + phrase + '"' : q);
  return rows.map((r) => {
    const body = String(r.excerpt);
    const start = findExcerptStart(body, q);
    return {
      slug: String(r.slug),
      title: String(r.title),
      field: String(r.field),
      anchor: String(r.anchor),
      excerpt:
        (start ? '…' : '') +
        body.slice(start, start + 110) +
        (body.length > start + 110 ? '…' : ''),
    };
  });
}

export function rebuild(db: DB, index: (db: DB, id: number, item: StoredWork) => void) {
  transaction(db, () => {
    db.exec('DROP TABLE IF EXISTS sections; DROP TABLE IF EXISTS search;' + indexSchema);
    for (const row of db.prepare('SELECT slug,id,version FROM versions').iterate()) {
      index(db, Number(row.id), work(db, String(row.slug), String(row.version))!);
    }
  });
}
