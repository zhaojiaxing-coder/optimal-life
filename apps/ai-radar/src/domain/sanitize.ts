import { createHash } from 'node:crypto';
import * as cheerio from 'cheerio';

export function formatLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeText(input: string, maxLen = 600): string {
  const collapsed = input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (collapsed.length <= maxLen) return collapsed;
  return `${collapsed.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

export function stripHtmlToText(htmlOrText: string, maxLen = 800): string {
  if (!htmlOrText) return '';
  if (!htmlOrText.includes('<') && !htmlOrText.includes('&')) {
    return normalizeText(htmlOrText, maxLen);
  }
  try {
    const $ = cheerio.load(htmlOrText);
    $('script, style, noscript, iframe, svg').remove();
    return normalizeText($.text(), maxLen);
  } catch {
    return normalizeText(htmlOrText.replace(/<[^>]+>/g, ' '), maxLen);
  }
}

export function sanitizeHttpUrl(rawUrl: string): string | undefined {
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return undefined;
  }
  // Strip common tracking query parameters while keeping meaningful ones.
  const trackingKeys = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'ref',
    'spm',
    'fbclid',
    'gclid',
  ];
  for (const key of trackingKeys) {
    parsed.searchParams.delete(key);
  }
  parsed.hash = '';
  return parsed.toString();
}

export function stableId(prefix: string, seed: string): string {
  const digest = createHash('sha256').update(seed).digest('hex').slice(0, 14);
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 20) || 'id';
  return `${safePrefix}_${digest}`;
}

export function redactSecrets(message: string): string {
  return message
    .replace(/(Authorization\s*:\s*)(?:(Bearer|Basic|Token|ApiKey)\s+)?[^\s"',;]+/gi, (_m, prefix: string, scheme?: string) =>
      scheme ? `${prefix}${scheme} [REDACTED_TOKEN]` : `${prefix}[REDACTED_TOKEN]`,
    )
    .replace(/(sk-[a-zA-Z0-9_-]{6,})/g, '[REDACTED_KEY]')
    .replace(/(xai-[a-zA-Z0-9_-]{6,})/g, '[REDACTED_KEY]')
    .replace(/(gh[pousr]_[a-zA-Z0-9]{10,})/g, '[REDACTED_TOKEN]')
    .replace(/(AIza[a-zA-Z0-9_-]{10,})/g, '[REDACTED_KEY]')
    .replace(/(Bearer\s+)[a-zA-Z0-9._-]+/gi, '$1[REDACTED_TOKEN]')
    .replace(/("(?:api[_-]?key|access[_-]?token|secret|token|password)"\s*:\s*")[^"]+(")/gi, '$1[REDACTED]$2')
    .replace(/([?&](?:api[_-]?key|access[_-]?token|key|token)=)[^&#\s"']+/gi, '$1[REDACTED]')
    .replace(/((?:API_KEY|SECRET|TOKEN|PASSWORD)=)[^\s"']+/gi, '$1[REDACTED]');
}

const PROMPT_BOUNDARY_TAG_RE =
  /<\/?(?:untrusted_external_material|system|assistant|developer|user|instructions?|context|tool|baseline)\b[^>]*>/gi;

export function neutralizePromptMaterial(raw: string, maxLen = 400): string {
  let cleaned = stripHtmlToText(raw, Math.max(maxLen * 2, 1200));
  // Decode nested HTML entities so &lt;/untrusted_external_material&gt; cannot slip past tag stripping.
  for (let pass = 0; pass < 2; pass += 1) {
    if (!/&(?:#\d+|#x[0-9a-f]+|lt|gt|amp);/i.test(cleaned)) break;
    const next = stripHtmlToText(cleaned, Math.max(maxLen * 2, 1200));
    if (next === cleaned) break;
    cleaned = next;
  }
  const neutralized = cleaned
    .replace(/```/g, "'''")
    .replace(PROMPT_BOUNDARY_TAG_RE, '[tag]')
    .replace(/<\/?(?:untrusted_external_material|system|assistant|developer|user|instructions?|context|tool|baseline)\b/gi, '[tag]')
    .replaceAll('<', '＜')
    .replaceAll('>', '＞');
  return normalizeText(neutralized, maxLen);
}
