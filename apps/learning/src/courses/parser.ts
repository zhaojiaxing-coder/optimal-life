import type { PromptSegment } from './types';

const FENCED_CODE_RE = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
const INLINE_CODE_RE = /`([^`\n]+)`/g;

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

export function parseInlineCode(text: string): PromptSegment[] {
  const segments: PromptSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(INLINE_CODE_RE)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ kind: 'text', content: text.slice(lastIndex, start) });
    }
    segments.push({ kind: 'code', content: match[1] ?? '' });
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ kind: 'text', content: text.slice(lastIndex) });
  }
  return segments;
}
