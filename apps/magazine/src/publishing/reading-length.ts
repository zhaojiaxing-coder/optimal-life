import { createHash } from 'node:crypto';
import { load } from 'cheerio';
import type { WorkFrontmatter } from '@/lib/schemas';
import { renderSanitizedHtml } from '@server/storage/import';

// 发刊验收按有效正文字数计算，主文需要比普通文章更长。
const CHARS_PER_MINUTE = 400;
const LEAD_MINUTES = 7;
const MIN_MINUTES = 5;
const MAX_MINUTES = 20;
export const LEAD_MIN_EFFECTIVE_CHARS = LEAD_MINUTES * CHARS_PER_MINUTE;
const MIN_CHARS = MIN_MINUTES * CHARS_PER_MINUTE;
const MAX_CHARS = MAX_MINUTES * CHARS_PER_MINUTE;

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

const EFFECTIVE_CHARS_CACHE_LIMIT = 512;
const effectiveCharsCache = new Map<string, number>();

function countEffectiveVisibleCharsFromHtml(html: string) {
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
 * Extract effective visible prose length from sanitized HTML, excluding headings,
 * hidden/non-prose markup, punctuation, whitespace/entities, and duplicate lines/blocks.
 * Results are cached in a bounded LRU map keyed by SHA-256 of the HTML string.
 */
export function effectiveVisibleCharsFromHtml(html: string) {
  const key = createHash('sha256').update(html).digest('hex');
  const cached = effectiveCharsCache.get(key);
  if (cached !== undefined) {
    // Refresh insertion order for LRU eviction.
    effectiveCharsCache.delete(key);
    effectiveCharsCache.set(key, cached);
    return cached;
  }
  const total = countEffectiveVisibleCharsFromHtml(html);
  if (effectiveCharsCache.size >= EFFECTIVE_CHARS_CACHE_LIMIT) {
    const oldest = effectiveCharsCache.keys().next().value;
    if (oldest !== undefined) effectiveCharsCache.delete(oldest);
  }
  effectiveCharsCache.set(key, total);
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
