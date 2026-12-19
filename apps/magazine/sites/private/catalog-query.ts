import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { hash, type Article } from '@server/sources/service';
import { topics as catalogTopics } from '@server/sources/catalog';
import { workFrontmatterSchema } from '@/lib/schemas';
import { assessWork } from '@server/publishing/reading-length';
import { localDay } from '@server/library/work-queries';
import { type DB, home, outside } from '@server/storage/database';
import { issue, work, releasedIds } from '@server/library/work-queries';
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

function isWithin(parent: string, child: string): boolean {
  const rel = path.relative(parent, child);
  return Boolean(rel) && rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
}

function resolveSourcesIndexFile(root: string): string | undefined {
  const safeRoot = outside(root);
  if (!existsSync(safeRoot)) return undefined;
  const realRoot = realpathSync(safeRoot);
  outside(realRoot);

  const sourcesDir = path.join(realRoot, 'editorial', 'sources');
  if (!existsSync(sourcesDir) || !lstatSync(sourcesDir).isDirectory()) return undefined;
  const realDir = realpathSync(sourcesDir);
  outside(realDir);
  if (!isWithin(realRoot, realDir)) return undefined;

  const indexFile = path.join(realDir, 'index.json');
  if (!existsSync(indexFile) || !lstatSync(indexFile).isFile()) return undefined;
  const realFile = realpathSync(indexFile);
  outside(realFile);
  if (path.relative(realDir, realFile) !== 'index.json') return undefined;
  return realFile;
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
  const rows = db.prepare(`SELECT slug,id,version FROM versions JOIN (${releasedIds}) USING(slug,id)`).all(day);
  const items: LibraryWork[] = [];

  for (const row of rows) {
    const slug = String(row.slug ?? '');
    const id = Number(row.id);
    if (!slug || !Number.isFinite(id) || hidden.has(slug)) continue;

    const entry = work(db, slug, String(row.version));
    if (!entry) continue;

    const parsed = workFrontmatterSchema.safeParse(entry.data);
    if (!parsed.success) continue;

    const data = parsed.data;
    if (data.status !== 'ready' || data.publishedAt > day) continue;

    const depth = assessWork(data, entry.html);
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

// A missing snapshot must not orphan links to the remaining articles.
export function readShelfIndex(root: string) {
  const indexFile = resolveSourcesIndexFile(root);
  if (!indexFile) throw new Error('来源目录不可用');
  const dir = path.dirname(indexFile);
  const index = JSON.parse(readFileSync(indexFile, 'utf8'));
  if (!Array.isArray(index?.articles)) throw new Error('来源索引不可用');
  const articles: Article[] = [];
  const digests = new Set<string>();
  const urls = new Set<string>();
  for (const candidate of index.articles) {
    const parsed = sourceItemSchema.safeParse(candidate);
    if (!parsed.success) continue;
    const meta = parsed.data;
    if (digests.has(meta.digest) || urls.has(meta.url)) continue;
    try {
      const file = path.join(dir, hash(meta.url) + '.json');
      if (!lstatSync(file).isFile()) continue;
      const stored = JSON.parse(readFileSync(file, 'utf8'));
      const a: Article = stored.article;
      if (a.url !== meta.url || a.digest !== meta.digest || a.title !== meta.title ||
          typeof a.fetchedAt !== 'string' || typeof a.language !== 'string' ||
          typeof a.publisher !== 'string' || (a.body != null && typeof a.body !== 'string')) continue;
      digests.add(meta.digest);
      urls.add(meta.url);
      articles.push({ ...a, topic: meta.topic, guide: meta.guide, stale: !!stored.failure || meta.stale });
    } catch {
      continue;
    }
  }
  const latest = Array.isArray(index.recent)
    ? index.recent.flatMap((batch: { urls?: string[] }) => batch?.urls ?? []) : [];
  return { dir, articles, latest, total: index.articles.length };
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
