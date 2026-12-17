import { load } from 'cheerio';
import {
  issueDataSchema,
  workFrontmatterSchema,
  type IssueData,
  type WorkFrontmatter,
} from '../lib/schemas';
import { type DB, transaction, checkMedia } from './database';
import { insertIssue, renderSanitizedHtml } from './import';

const CHARS_PER_MINUTE = 400;
export const LEAD_MIN_EFFECTIVE_CHARS = 7 * CHARS_PER_MINUTE;
const MIN_CHARS = 5 * CHARS_PER_MINUTE;
const MAX_CHARS = 20 * CHARS_PER_MINUTE;

const BLOCK_TAGS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'dd',
  'details',
  'div',
  'dl',
  'dt',
  'figcaption',
  'figure',
  'footer',
  'header',
  'hgroup',
  'hr',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'summary',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'ul',
]);
const BLOCK_SELECTOR = [...BLOCK_TAGS].join(',');

export function extractMarkdownBody(md: string) {
  const front = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(md);
  return front ? md.slice(front[0].length) : md;
}

function extractVisibleBlocks(html: string) {
  const $ = load(html, null, false);
  $('h1, h2, h3, h4, h5, h6, figure, figcaption, script, style, noscript, template').remove();
  $('br').replaceWith('\n');

  const blocks: string[] = [];
  const walk = (container: ReturnType<typeof $>) => {
    let inline = '';
    const flush = () => {
      if (inline) {
        blocks.push(inline);
        inline = '';
      }
    };
    for (const node of container.contents().toArray()) {
      if (node.type === 'text') {
        inline += node.data;
        continue;
      }
      if (node.type !== 'tag') continue;
      const el = $(node);
      if (BLOCK_TAGS.has(node.name) || el.find(BLOCK_SELECTOR).length > 0) {
        flush();
        walk(el);
      } else {
        inline += el.text();
      }
    }
    flush();
  };

  walk($.root());
  return blocks;
}

/**
 * Extract effective visible prose length from sanitized HTML, excluding headings,
 * hidden/non-prose markup, punctuation, whitespace/entities, and duplicate lines/blocks.
 */
export function effectiveVisibleCharsFromHtml(html: string) {
  const blocks = extractVisibleBlocks(html);
  const seenParagraphs = new Set<string>();
  const seenLines = new Set<string>();
  let total = 0;

  for (const block of blocks) {
    const blockLines: string[] = [];
    const blockSeenLines = new Set<string>();
    for (const rawLine of block.split(/\r?\n/)) {
      const compact = rawLine
        .normalize('NFKC')
        .replace(/(?:https?:\/\/|mailto:)[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/gi, '')
        .replace(/[^\p{L}\p{N}]+/gu, '');
      if (!compact) continue;
      const lineKey = compact.toLowerCase();
      if (blockSeenLines.has(lineKey)) continue;
      if (compact.length >= 6 && seenLines.has(lineKey)) continue;
      blockSeenLines.add(lineKey);
      seenLines.add(lineKey);
      blockLines.push(compact);
    }

    const paragraph = blockLines.join('');
    if (!paragraph) continue;
    const paragraphKey = paragraph.toLowerCase();
    if (seenParagraphs.has(paragraphKey)) continue;
    seenParagraphs.add(paragraphKey);
    total += paragraph.length;
  }
  return total;
}

/**
 * Render Markdown through the import sanitizer and measure effective visible prose length
 * for source-editorial lead works.
 */
export function effectiveVisibleChars(body: string) {
  return effectiveVisibleCharsFromHtml(renderSanitizedHtml(body));
}

// Compare before rounding. A 4.9-minute piece must not qualify as a five-minute read.
export function assessReading(chars: number, lead = false) {
  const minimum = lead ? LEAD_MIN_EFFECTIVE_CHARS : MIN_CHARS;
  const reason = chars < minimum
    ? `${lead ? '主文' : '文章'}待扩写：正文 ${chars} 字，至少 ${minimum} 字，建议补充证据、反例和实际推演。`
    : chars > MAX_CHARS ? `需精简：正文 ${chars} 字，超过 ${MAX_CHARS} 字。` : undefined;
  return {
    reason,
    minutes: Math.max(1, Math.ceil(chars / CHARS_PER_MINUTE)),
    short: chars < LEAD_MIN_EFFECTIVE_CHARS,
  };
}

export function assessWork(data: WorkFrontmatter, html: string, lead = data.dailySlot === 'leadWork') {
  // The duration of a gallery or an external article cannot be inferred from its local caption.
  const chars = data.kind === 'photo_story' || data.kind === 'external_curated'
    ? data.readingMinutes * CHARS_PER_MINUTE
    : effectiveVisibleCharsFromHtml(html);
  return assessReading(chars, lead);
}

export function localDay(date = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0');
  return [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('-');
}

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
  let leads = 0;
  // An updated version of an issued work does not count as a new article.
  const rows = db.prepare(`
    SELECT v.id,v.slug,v.data,v.html,v.md FROM current c JOIN versions v ON v.id=c.id
    WHERE json_extract(v.data,'$.dailySlot') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM versions old JOIN slots s ON old.id=s.id WHERE old.slug=v.slug)
    ORDER BY v.id`);
  const indexed = db.prepare(`
    SELECT count(*) AS total, count(search.rowid) AS indexed
    FROM sections LEFT JOIN search ON search.rowid=sections.rowid WHERE sections.id=?`);
  for (const row of rows.iterate()) {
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
  return transaction(db, () => {
    const existing = db.prepare('SELECT data FROM issues WHERE day=?').get(day);
    const latest = db.prepare('SELECT max(number) AS number,max(day) AS day FROM issues').get();
    const { picks, leads, skipped } = select(db, root, day);
    if (existing)
      return {
        state: 'issued',
        item: JSON.parse(String(existing.data)) as IssueData,
        leads,
        skipped,
      };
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
  });
}
