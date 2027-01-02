import { type DB, indexSchema, transaction } from '@server/storage/database';
import { localDay, releasedIds, work, type StoredWork } from '@server/library/work-queries';

const MAX_QUERY_LENGTH = 120;
const EXCERPT_LENGTH = 110;
const CONTEXT_BEFORE_MATCH = 25;

export const normalize = (s: string) =>
  s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();

const graphemes = new Intl.Segmenter('und', { granularity: 'grapheme' });

function excerptBounds(raw: string, query: string) {
  const text = normalize(raw);
  const hit = query ? text.indexOf(query) : -1;
  const parts = graphemes.segment(raw);
  // 整串归一化会合并空白、组合重音并按上下文转换大小写，不能逐码点累加偏移。
  function rawOffset(offset: number) {
    if (text === raw) return offset;
    let lo = 0;
    let hi = raw.length;
    while (lo < hi) {
      const part = parts.containing(Math.floor((lo + hi) / 2))!;
      const end = part.index + part.segment.length;
      if (normalize(raw.slice(0, end)).length > offset) hi = part.index;
      else lo = end;
    }
    return lo;
  }

  const first = hit < 0 ? 0 : rawOffset(hit);
  const last = hit < 0 ? undefined : parts.containing(rawOffset(hit + query.length - 1));
  const matchEnd = last ? last.index + last.segment.length : first;
  // 110 是上下文预算。查询本身最长 120，优先展示完整命中，再向两侧对齐字素。
  const left = Math.max(0, first - CONTEXT_BEFORE_MATCH, matchEnd - EXCERPT_LENGTH);
  const start = parts.containing(Math.min(first, left))?.index ?? 0;
  const right = Math.max(start + EXCERPT_LENGTH, matchEnd);
  const tail = parts.containing(right - 1);
  const end = tail ? tail.index + tail.segment.length : raw.length;
  return { start, end };
}

export function findExcerptStart(raw: string, normalizedQuery: string): number {
  return excerptBounds(raw, normalizedQuery).start;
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
          .iterate(day);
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
    const { start, end } = excerptBounds(body, q);
    return {
      slug: String(r.slug),
      title: String(r.title),
      field: String(r.field),
      anchor: String(r.anchor),
      excerpt:
        (start ? '…' : '') +
        body.slice(start, end) +
        (body.length > end ? '…' : ''),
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
