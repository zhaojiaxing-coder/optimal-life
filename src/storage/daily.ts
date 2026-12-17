import { load } from 'cheerio';
import {
  issueDataSchema,
  workFrontmatterSchema,
  type IssueData,
  type WorkFrontmatter,
} from '../lib/schemas';
import { type DB, transaction, checkMedia } from './database';
import { insertIssue, renderSanitizedHtml } from './import';

export const LEAD_MIN_EFFECTIVE_CHARS = 1800;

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
  $('h1, h2, h3, h4, h5, h6, script, style, noscript, template').remove();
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

export interface LeadDepthResult {
  ok: boolean;
  effectiveChars: number;
  minChars: number;
  reason?: string;
}

function buildLeadDepth(effectiveChars: number, minChars: number): LeadDepthResult {
  if (effectiveChars >= minChars) return { ok: true, effectiveChars, minChars };
  return {
    ok: false,
    effectiveChars,
    minChars,
    reason:
      `主文待扩写：有效可见正文约 ${effectiveChars} 字（已去标题、标记、空白与重复段落），低于下限 ${minChars} 字；` +
      '建议对照原文补足具体问题、证据与边界、替代选择及日常迁移推演后重新核对，或改设为副栏（knowledgeWork/discoveryWork/artWork）。',
  };
}

export function assessLeadDepth(
  body: string,
  minChars = LEAD_MIN_EFFECTIVE_CHARS,
): LeadDepthResult {
  return buildLeadDepth(effectiveVisibleChars(body), minChars);
}

export function assessLeadDepthFromHtml(
  html: string,
  minChars = LEAD_MIN_EFFECTIVE_CHARS,
): LeadDepthResult {
  return buildLeadDepth(effectiveVisibleCharsFromHtml(html), minChars);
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
      if (key === 'leadWork' && data.reviewDigest && data.kind === 'essay') {
        const html =
          row.html != null
            ? String(row.html)
            : renderSanitizedHtml(extractMarkdownBody(String(row.md)));
        const depth = assessLeadDepthFromHtml(html);
        if (!depth.ok) throw new Error(depth.reason);
      }
      if (key === 'leadWork') leads++;
      picks[key] ??= data;
    } catch (error) {
      skipped.push(
        String(row.slug) + ' · ' + (error instanceof Error ? error.message : String(error)),
      );
    }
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
