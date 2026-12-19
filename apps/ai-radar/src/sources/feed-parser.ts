import * as cheerio from 'cheerio';
import type { SubscriptionSource } from './subscriptions.js';
import type { CandidateRecord } from '../domain/schemas.js';
import {
  normalizeText,
  sanitizeHttpUrl,
  stableId,
  stripHtmlToText,
} from '../domain/sanitize.js';

function parseDateIso(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const ts = Date.parse(trimmed);
  if (!Number.isFinite(ts)) return undefined;
  return new Date(ts).toISOString();
}

function assertValidFeedDocument(xml: string, $: cheerio.CheerioAPI): void {
  const head = xml.slice(0, 600).trimStart().toLowerCase();
  if (head.startsWith('<!doctype html') || head.startsWith('<html') || $('html').length > 0) {
    throw new Error('返回内容为 HTML 页面而非 RSS/Atom 订阅源');
  }
  const hasFeedRoot =
    $('feed').length > 0 ||
    $('rss').length > 0 ||
    $('channel').length > 0 ||
    $('rdf\\:RDF').length > 0;
  if (!hasFeedRoot) {
    throw new Error('返回内容缺少合法的 RSS/Atom 根节点');
  }
}

export function parseFeedXml(
  xml: string,
  source: SubscriptionSource,
  maxItems = source.maxItems ?? 12,
): CandidateRecord[] {
  const $ = cheerio.load(xml, { xmlMode: true });
  assertValidFeedDocument(xml, $);

  const results: CandidateRecord[] = [];
  const seenUrls = new Set<string>();

  const atomEntries = $('feed > entry');
  if (atomEntries.length > 0) {
    atomEntries.each((_, el) => {
      if (results.length >= maxItems) return;
      const entry = $(el);
      const title = normalizeText(entry.find('title').first().text(), 280);
      let rawLink = '';
      entry.find('link').each((__, linkEl) => {
        const rel = $(linkEl).attr('rel');
        const href = $(linkEl).attr('href');
        if (href && (!rel || rel === 'alternate')) {
          rawLink = href;
          return false;
        }
        return undefined;
      });
      if (!rawLink) {
        rawLink = entry.find('link').first().attr('href') ?? entry.find('id').first().text();
      }
      const url = sanitizeHttpUrl(rawLink);
      if (!title || !url || seenUrls.has(url)) return;
      seenUrls.add(url);

      const publishedRaw =
        entry.find('published').first().text() ||
        entry.find('dc\\:date').first().text() ||
        '';
      const updatedRaw = entry.find('updated').first().text() || '';
      const publishedAt = parseDateIso(publishedRaw);
      const updatedAt = parseDateIso(updatedRaw);
      const author =
        normalizeText(entry.find('author > name').first().text(), 120) || source.publisher;
      const bodyRaw =
        entry.find('summary').first().text() || entry.find('content').first().text() || '';
      const snippet = stripHtmlToText(bodyRaw, 700) || title;

      results.push({
        sourceId: stableId(source.id, `${url}|${publishedAt ?? 'undated'}`),
        channelId: source.id,
        channelName: source.name,
        originKind: 'atom',
        sourceType: source.category,
        language: source.language,
        title,
        url,
        publisher: source.publisher,
        author,
        publishedAt,
        updatedAt: updatedAt && updatedAt !== publishedAt ? updatedAt : undefined,
        snippet,
      });
    });
    return results;
  }

  // RSS 2.0 / RDF (<item>)
  $('item').each((_, el) => {
    if (results.length >= maxItems) return;
    const item = $(el);
    const title = normalizeText(item.find('title').first().text(), 280);
    const rawLink =
      item.find('link').first().text().trim() ||
      item.find('guid').first().text().trim();
    const url = sanitizeHttpUrl(rawLink);
    if (!title || !url || seenUrls.has(url)) return;
    seenUrls.add(url);

    const publishedRaw =
      item.find('pubDate').first().text() ||
      item.find('dc\\:date').first().text() ||
      item.find('date').first().text() ||
      '';
    const publishedAt = parseDateIso(publishedRaw);
    const author =
      normalizeText(
        item.find('dc\\:creator').first().text() || item.find('author').first().text(),
        120,
      ) || source.publisher;
    const bodyRaw =
      item.find('description').first().text() ||
      item.find('content\\:encoded').first().text() ||
      '';
    const snippet = stripHtmlToText(bodyRaw, 700) || title;

    results.push({
      sourceId: stableId(source.id, `${url}|${publishedAt ?? 'undated'}`),
      channelId: source.id,
      channelName: source.name,
      originKind: 'rss',
      sourceType: source.category,
      language: source.language,
      title,
      url,
      publisher: source.publisher,
      author,
      publishedAt,
      snippet,
    });
  });

  return results;
}
