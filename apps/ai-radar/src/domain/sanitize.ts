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
    .replace(/(sk-[a-zA-Z0-9_-]{6,})/g, '[REDACTED_KEY]')
    .replace(/(Bearer\s+)[a-zA-Z0-9._-]+/gi, '$1[REDACTED_TOKEN]')
    .replace(/((?:API_KEY|SECRET|TOKEN|PASSWORD)=)[^\s"']+/gi, '$1[REDACTED]');
}

export function neutralizePromptMaterial(raw: string, maxLen = 400): string {
  const cleaned = stripHtmlToText(raw, maxLen);
  // Strip characters commonly used to break delimiter boundaries.
  return cleaned
    .replace(/```/g, "'''")
    .replace(/<\/?(?:system|assistant|developer|user|instructions?)[^>]*>/gi, '[tag]')
    .trim();
}
