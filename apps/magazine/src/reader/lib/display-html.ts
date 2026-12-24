const SKIP_TAGS = new Set(['code', 'pre', 'kbd', 'samp', 'script', 'style', 'textarea']);
const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

function readTagEnd(html: string, start: number): number {
  let quote: '"' | "'" | null = null;
  for (let i = start + 1; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  return -1;
}

/**
 * Repairs literal `**...**` emphasis markers inside `<p>` text nodes at display
 * time while skipping code/pre/kbd/samp/script/style/textarea elements, tags,
 * and HTML comments. Shared by both the private and curated readers.
 */
export function formatDisplayHtml(html: string): string {
  const skipStack: string[] = [];
  let pDepth = 0;
  let out = '';
  let i = 0;

  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      const text = html.slice(i);
      out +=
        pDepth > 0 && skipStack.length === 0
          ? text.replace(/\*\*([^*\n]+?)\*\*/gu, '<strong>$1</strong>')
          : text;
      break;
    }

    if (lt > i) {
      const text = html.slice(i, lt);
      out +=
        pDepth > 0 && skipStack.length === 0
          ? text.replace(/\*\*([^*\n]+?)\*\*/gu, '<strong>$1</strong>')
          : text;
      i = lt;
    }

    if (html.startsWith('<!--', i)) {
      const endComment = html.indexOf('-->', i + 4);
      if (endComment === -1) {
        out += html.slice(i);
        break;
      }
      out += html.slice(i, endComment + 3);
      i = endComment + 3;
      continue;
    }

    const gt = readTagEnd(html, i);
    if (gt === -1) {
      out += html.slice(i);
      break;
    }

    const token = html.slice(i, gt + 1);
    const match = /^<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)/.exec(token);
    if (match) {
      const isClose = match[1] === '/';
      const tag = match[2]!.toLowerCase();
      const selfClosing = !isClose && (VOID_TAGS.has(tag) || /\/\s*>$/.test(token));

      if (!selfClosing) {
        if (isClose) {
          const skipIdx = skipStack.lastIndexOf(tag);
          if (skipIdx !== -1) {
            skipStack.splice(skipIdx);
          } else if (tag === 'p' && pDepth > 0 && skipStack.length === 0) {
            pDepth--;
          }
        } else if (SKIP_TAGS.has(tag)) {
          skipStack.push(tag);
        } else if (tag === 'p' && skipStack.length === 0) {
          pDepth++;
        }
      }
    }

    out += token;
    i = gt + 1;
  }

  return out;
}
