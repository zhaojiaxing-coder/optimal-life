import { type DB, indexSchema, transaction } from '@server/storage/database';
import { localDay, releasedIds, work, type StoredWork } from '@server/library/work-queries';

const MAX_QUERY_LENGTH = 120;
const EXCERPT_LENGTH = 110;
const CONTEXT_BEFORE_MATCH = 25;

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
  return hit === -1 ? 0 : Math.max(0, (rawOffsets[hit] ?? 0) - CONTEXT_BEFORE_MATCH);
}

// Encode adjacent character pairs, including punctuation. MATCH sees only safe ASCII tokens.
export function tokens(text: string) {
  const points = Array.from(normalize(text), (c) => c.codePointAt(0)!.toString(16));
  return points
    .slice(1)
    .map((p, i) => points[i] + 'z' + p)
    .join(' ');
}
export function search(db: DB, query: string, day = localDay()) {
  const q = normalize(query);
  if (!q || q.length > MAX_QUERY_LENGTH) return [];
  const phrase = tokens(q);
  const rows = phrase
    ? db
        .prepare(
          `WITH hits AS (
    SELECT slug,field,anchor,excerpt,json_extract(data,'$.title') AS title,
    row_number() OVER(PARTITION BY slug ORDER BY
      CASE field WHEN '正文' THEN 0 WHEN '标题' THEN 1 ELSE 2 END, sections.rowid) AS n
    FROM search JOIN sections ON sections.rowid=search.rowid JOIN (${releasedIds}) USING(id) JOIN versions USING(slug,id)
    WHERE search MATCH ?)
    SELECT * FROM hits WHERE n=1 ORDER BY title,slug LIMIT 100`,
        )
        .all(day, '"' + phrase + '"')
    : (() => {
        // SQLite lower() only folds ASCII; filter single-character queries via Unicode normalize().
        const priority: Record<string, number> = { 正文: 0, 标题: 1 };
        const bestBySlug = new Map<string, Record<string, unknown> & { _rank: number; _rowid: number }>();
        const candidates = db
          .prepare(
            `SELECT sections.rowid AS rowid,slug,field,anchor,excerpt,json_extract(data,'$.title') AS title
             FROM sections JOIN (${releasedIds}) USING(id) JOIN versions USING(slug,id)`,
          )
          .all(day);
        for (const r of candidates) {
          if (!normalize(String(r.excerpt)).includes(q)) continue;
          const slug = String(r.slug);
          const rank = priority[String(r.field)] ?? 2;
          const rowid = Number(r.rowid);
          const prev = bestBySlug.get(slug);
          if (!prev || rank < prev._rank || (rank === prev._rank && rowid < prev._rowid)) {
            bestBySlug.set(slug, { ...r, _rank: rank, _rowid: rowid });
          }
        }
        return [...bestBySlug.values()]
          .sort((a, b) => {
            const ta = String(a.title);
            const tb = String(b.title);
            if (ta !== tb) return ta < tb ? -1 : 1;
            const sa = String(a.slug);
            const sb = String(b.slug);
            return sa < sb ? -1 : sa > sb ? 1 : 0;
          })
          .slice(0, 100);
      })();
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
        body.slice(start, start + EXCERPT_LENGTH) +
        (body.length > start + EXCERPT_LENGTH ? '…' : ''),
    };
  });
}

export function rebuild(db: DB, index: (db: DB, id: number, item: StoredWork) => void) {
  transaction(db, () => {
    db.exec('DROP TABLE IF EXISTS sections; DROP TABLE IF EXISTS search;' + indexSchema);
    for (const row of db.prepare('SELECT slug,id,version FROM versions').iterate()) {
      const entry = work(db, String(row.slug), String(row.version));
      if (entry) index(db, Number(row.id), entry);
    }
  });
}
