import { lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { hash, type Article } from '@server/sources/service';
import { topics as catalogTopics } from '@server/sources/catalog';
import { workFrontmatterSchema } from '@/lib/schemas';
import { assessWork } from '@server/publishing/reading-length';
import { localDay } from '@server/library/work-queries';
import { type DB, home, resolveOutsideFile } from '@server/storage/database';
import { issue, releasedIds } from '@server/library/work-queries';
import sample from '@demo/content/issues/issue-01.json' with { type: 'json' };
import { listOverriddenEditions } from '@server/publishing/edition';

export interface LibraryWork {
  id: number;
  slug: string;
  title: string;
  topic: string;
  readingMinutes: number;
  deck: string;
  publishedAt: string;
}

export interface LibrarySourceItem {
  digest: string;
  topic: string;
  publisher: string;
  guide: string;
  url: string;
  offline: boolean;
  language?: string;
}

export interface LibrarySourceGroup {
  topic: string;
  items: LibrarySourceItem[];
}

export interface LibrarySourceDirectory {
  available: boolean;
  groups: LibrarySourceGroup[];
  totalCount: number;
  offlineCount: number;
  skippedCount: number;
}

const sourceItemSchema = z.object({
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  topic: z.string().trim().refine(topic => Object.hasOwn(catalogTopics, topic)),
  title: z.string().trim().min(1),
  publisher: z.string().trim().min(1),
  guide: z.string().trim().min(1),
  url: z.url({ protocol: /^https$/ }),
  offline: z.boolean().optional(),
  stale: z.boolean().optional(),
  language: z.string().trim().min(1).optional(),
});

const storedArticleSchema = z.object({
  url: z.url({ protocol: /^https$/ }),
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  title: z.string().min(1),
  fetchedAt: z.string(),
  language: z.string(),
  publisher: z.string(),
  characters: z.number().optional(),
  body: z.string().optional(),
  license: z.string().optional(),
  basis: z.string().optional(),
  notice: z.string().optional(),
  author: z.string().optional(),
  published: z.string().optional(),
  stale: z.boolean().optional(),
});

function resolveSourcesIndexFile(root: string): string | undefined {
  return resolveOutsideFile(root, ['editorial', 'sources'], 'index.json');
}

// Match the seed by its actual contents. A personal issue numbered 1 can be unrelated.
function archiveOnlySlugs(db: DB, day: string, root: string) {
  const hidden = new Set<string>();
  const first = issue(db, sample.issueNumber);
  if (first?.orderedSlots.length === 4 && first.orderedSlots.every(({ slotKey, pinnedVersion, work }) =>
    sample[slotKey].slug === work.data.slug && sample[slotKey].version === pinnedVersion
  )) {
    for (const slot of first.orderedSlots) hidden.add(slot.work.data.slug);
  }

  // A replaced story may have a newer revision under the same slug.
  const editions = listOverriddenEditions(db, { root, day });
  for (const { original } of editions)
    for (const slot of original.orderedSlots) hidden.add(slot.work.data.slug);
  for (const { resolved } of editions)
    for (const slot of resolved.orderedSlots) hidden.delete(slot.work.data.slug);
  return hidden;
}

export function listLibraryWorks(db: DB, day = localDay(), root = home()): LibraryWork[] {
  const hidden = archiveOnlySlugs(db, day, root);
  const rows = db
    .prepare(
      `SELECT v.slug, v.id, v.data, v.html
       FROM versions v
       JOIN (${releasedIds}) r ON r.slug = v.slug AND r.id = v.id`,
    )
    .all(day);
  const items: LibraryWork[] = [];

  for (const row of rows) {
    const slug = String(row.slug ?? '');
    const id = Number(row.id);
    if (!slug || !Number.isFinite(id) || hidden.has(slug)) continue;

    let rawData: unknown;
    try {
      rawData = JSON.parse(String(row.data));
    } catch {
      continue;
    }

    const parsed = workFrontmatterSchema.safeParse(rawData);
    if (!parsed.success) continue;

    const data = parsed.data;
    if (data.status !== 'ready' || data.publishedAt > day) continue;

    const depth = assessWork(data, String(row.html ?? ''));
    if (depth.reason) continue;
    items.push({
      id,
      slug: data.slug,
      title: data.title,
      topic: data.topic,
      readingMinutes: depth.minutes,
      deck: data.deck,
      publishedAt: data.publishedAt,
    });
  }

  items.sort((a, b) => {
    if (a.publishedAt !== b.publishedAt) {
      return a.publishedAt > b.publishedAt ? -1 : 1;
    }
    return b.id - a.id;
  });

  return items;
}

interface FileSignature {
  ino: bigint;
  size: bigint;
  mtimeNs: bigint;
  ctimeNs: bigint;
}

interface TrackedFile {
  file: string;
  sig: FileSignature | null;
}

interface ShelfIndexCacheEntry {
  indexSig: FileSignature;
  trackedFiles: TrackedFile[];
  dir: string;
  articles: Article[];
  latest: string[];
  total: number;
}

const SHELF_CACHE_LIMIT = 32;
const shelfIndexCache = new Map<string, ShelfIndexCacheEntry>();

function regularFileSignature(file: string): FileSignature | null {
  try {
    const stat = lstatSync(file, { bigint: true });
    if (!stat.isFile()) return null;
    return { ino: stat.ino, size: stat.size, mtimeNs: stat.mtimeNs, ctimeNs: stat.ctimeNs };
  } catch {
    return null;
  }
}

function sameSignature(a: FileSignature | null, b: FileSignature | null): boolean {
  if (a === null || b === null) return a === b;
  return a.ino === b.ino && a.size === b.size && a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
}

function cloneShelfIndex(entry: ShelfIndexCacheEntry) {
  return {
    dir: entry.dir,
    articles: entry.articles.map((article) => ({ ...article })),
    latest: [...entry.latest],
    total: entry.total,
  };
}

function isShelfCacheValid(entry: ShelfIndexCacheEntry, indexSig: FileSignature): boolean {
  if (!sameSignature(entry.indexSig, indexSig)) return false;
  for (const tracked of entry.trackedFiles) {
    if (!sameSignature(tracked.sig, regularFileSignature(tracked.file))) {
      return false;
    }
  }
  return true;
}

// A missing snapshot must not orphan links to the remaining articles.
export function readShelfIndex(root: string) {
  const indexFile = resolveSourcesIndexFile(root);
  if (!indexFile) throw new Error('来源目录不可用');
  const indexSig = regularFileSignature(indexFile);
  if (!indexSig) throw new Error('来源索引不可用');

  const cached = shelfIndexCache.get(indexFile);
  if (cached && isShelfCacheValid(cached, indexSig)) {
    shelfIndexCache.delete(indexFile);
    shelfIndexCache.set(indexFile, cached);
    return cloneShelfIndex(cached);
  }

  const dir = path.dirname(indexFile);
  const index = JSON.parse(readFileSync(indexFile, 'utf8'));
  if (!Array.isArray(index?.articles)) throw new Error('来源索引不可用');
  const articles: Article[] = [];
  const digests = new Set<string>();
  const urls = new Set<string>();
  const trackedFiles: TrackedFile[] = [];
  for (const candidate of index.articles) {
    const parsed = sourceItemSchema.safeParse(candidate);
    if (!parsed.success) continue;
    const meta = parsed.data;
    if (digests.has(meta.digest) || urls.has(meta.url)) continue;
    const file = path.join(dir, hash(meta.url) + '.json');
    const fileSig = regularFileSignature(file);
    trackedFiles.push({ file, sig: fileSig });
    if (!fileSig) continue;
    try {
      const stored = JSON.parse(readFileSync(file, 'utf8'));
      const articleParsed = storedArticleSchema.safeParse(stored?.article);
      if (!articleParsed.success) continue;
      const a = articleParsed.data;
      if (a.url !== meta.url || a.digest !== meta.digest || a.title !== meta.title) continue;
      digests.add(meta.digest);
      urls.add(meta.url);
      articles.push({
        ...(stored.article as Article),
        topic: meta.topic,
        guide: meta.guide,
        stale: !!stored.failure || meta.stale,
      });
    } catch {
      continue;
    }
  }
  const latest = Array.isArray(index.recent)
    ? index.recent.flatMap((batch: { urls?: string[] }) => batch?.urls ?? []) : [];
  const entry: ShelfIndexCacheEntry = {
    indexSig,
    trackedFiles,
    dir,
    articles,
    latest,
    total: index.articles.length,
  };
  if (shelfIndexCache.size >= SHELF_CACHE_LIMIT) {
    const oldest = shelfIndexCache.keys().next().value;
    if (oldest !== undefined) shelfIndexCache.delete(oldest);
  }
  shelfIndexCache.set(indexFile, entry);
  return cloneShelfIndex(entry);
}

export function loadSourceDirectory(options?: { root?: string }): LibrarySourceDirectory {
  try {
    const { articles, total } = readShelfIndex(options?.root ?? home());
    const available = articles.filter(a => !a.stale);
    const groups = Object.keys(catalogTopics).map(topic => ({
      topic,
      items: available.filter(a => a.topic === topic)
        .map(({ digest, publisher, guide, url, language, body, license }) =>
          ({ digest, topic, publisher, guide, url, language, offline: !!(body && license) })),
    })).filter(group => group.items.length);
    return {
      available: true, groups, totalCount: available.length,
      offlineCount: available.filter(a => a.body && a.license).length,
      skippedCount: total - available.length,
    };
  } catch {
    return { available: false, groups: [], totalCount: 0, offlineCount: 0, skippedCount: 0 };
  }
}
