import type { PromptSegment } from './types';

const FENCED_CODE_RE = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
const INLINE_CODE_RE = /`([^`\n]+)`/g;
const RICH_INLINE_RE = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g;

export interface RichInlineSegment {
  kind: 'text' | 'code' | 'strong';
  content: string;
}

export function parseQuestionPrompt(prompt: string): PromptSegment[] {
  const segments: PromptSegment[] = [];
  let lastIndex = 0;
  for (const match of prompt.matchAll(FENCED_CODE_RE)) {
    const start = match.index ?? 0;
    const before = prompt.slice(lastIndex, start).trim();
    if (before) segments.push({ kind: 'text', content: before });
    const language = (match[1] ?? '').trim() || undefined;
    const content = (match[2] ?? '').replace(/\n+$/, '');
    segments.push({ kind: 'code', content, language });
    lastIndex = start + match[0].length;
  }
  const tail = prompt.slice(lastIndex).trim();
  if (tail) segments.push({ kind: 'text', content: tail });
  return segments;
}

function tokenizeInline<T extends RichInlineSegment>(
  text: string,
  pattern: RegExp,
  toToken: (match: RegExpExecArray) => T,
): Array<T | { kind: 'text'; content: string }> {
  const segments: Array<T | { kind: 'text'; content: string }> = [];
  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) segments.push({ kind: 'text', content: text.slice(lastIndex, start) });
    segments.push(toToken(match));
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) segments.push({ kind: 'text', content: text.slice(lastIndex) });
  return segments;
}

export function parseInlineCode(text: string): PromptSegment[] {
  return tokenizeInline(text, INLINE_CODE_RE, (match) => ({
    kind: 'code',
    content: match[1] ?? '',
  }));
}

export function parseRichInline(text: string): RichInlineSegment[] {
  return tokenizeInline(text, RICH_INLINE_RE, (match) => {
    const token = match[0];
    return token.startsWith('`')
      ? { kind: 'code', content: token.slice(1, -1) }
      : { kind: 'strong', content: token.slice(2, -2) };
  });
}
