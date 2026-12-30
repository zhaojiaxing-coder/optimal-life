import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import {
  tipCategoryFileSchema,
  type TipCategory,
  type TipItem,
  type TipsCatalog,
} from '@/lib/tips-schema';
import {
  home,
  isWithin,
  outside,
  resolveOutsideSubdir,
} from '@server/storage/database';

const JSON_FILE = /\.json$/i;
const TIPS_CACHE_LIMIT = 16;

interface FileSignature {
  ino: bigint;
  size: bigint;
  mtimeNs: bigint;
  ctimeNs: bigint;
}

interface EntryFingerprint {
  name: string;
  sig: FileSignature | null;
  realFile: string | null;
}

interface TipsCacheEntry {
  dirSig: FileSignature;
  entries: EntryFingerprint[];
  catalog: TipsCatalog;
}

const tipsCache = new Map<string, TipsCacheEntry>();

function statSignature(target: string, kind: 'file' | 'dir'): FileSignature | null {
  try {
    const stat = lstatSync(target, { bigint: true });
    if (kind === 'file' ? !stat.isFile() : !stat.isDirectory()) return null;
    return {
      ino: stat.ino,
      size: stat.size,
      mtimeNs: stat.mtimeNs,
      ctimeNs: stat.ctimeNs,
    };
  } catch {
    return null;
  }
}

function sameSignature(a: FileSignature | null, b: FileSignature | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    a.ino === b.ino &&
    a.size === b.size &&
    a.mtimeNs === b.mtimeNs &&
    a.ctimeNs === b.ctimeNs
  );
}

function sameFingerprints(a: EntryFingerprint[], b: EntryFingerprint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const left = a[i]!;
    const right = b[i]!;
    if (
      left.name !== right.name ||
      left.realFile !== right.realFile ||
      !sameSignature(left.sig, right.sig)
    ) {
      return false;
    }
  }
  return true;
}

function cloneTipsCatalog(catalog: TipsCatalog): TipsCatalog {
  const cloned: TipsCatalog = {
    available: catalog.available,
    categories: catalog.categories.map((cat) => ({
      ...cat,
      tips: cat.tips.map((tip) => ({
        ...tip,
        tags: [...tip.tags],
        sources: tip.sources.map((src) => ({ ...src })),
      })),
    })),
    totalCount: catalog.totalCount,
    skippedCount: catalog.skippedCount,
  };
  if (catalog.latestVerifiedAt !== undefined) {
    cloned.latestVerifiedAt = catalog.latestVerifiedAt;
  }
  return cloned;
}

export function loadTipsCatalog(options?: { root?: string }): TipsCatalog {
  const empty: TipsCatalog = {
    available: false,
    categories: [],
    totalCount: 0,
    skippedCount: 0,
  };

  let realDir: string | undefined;
  try {
    realDir = resolveOutsideSubdir(options?.root ?? home(), 'editorial', 'tips');
  } catch (error) {
    console.warn(
      '生活手册目录校验失败',
      error instanceof Error ? error.message : String(error),
    );
    return empty;
  }
  if (!realDir) return empty;

  const dirSig = statSignature(realDir, 'dir');
  if (!dirSig) return empty;

  let entries: string[];
  try {
    entries = readdirSync(realDir)
      .filter((name) => JSON_FILE.test(name))
      .sort((a, b) => a.localeCompare(b));
  } catch (error) {
    console.warn(
      '生活手册目录读取失败',
      error instanceof Error ? error.message : String(error),
    );
    return empty;
  }

  const entryFingerprints: EntryFingerprint[] = [];
  for (const name of entries) {
    const candidate = path.join(realDir, name);
    try {
      const sig = statSignature(candidate, 'file');
      if (!sig) {
        entryFingerprints.push({ name, sig: null, realFile: null });
        continue;
      }
      const realFile = realpathSync(candidate);
      outside(realFile);
      if (!isWithin(realDir, realFile) || path.relative(realDir, realFile) !== name) {
        entryFingerprints.push({ name, sig: null, realFile: null });
        continue;
      }
      entryFingerprints.push({ name, sig, realFile });
    } catch {
      entryFingerprints.push({ name, sig: null, realFile: null });
    }
  }

  const cached = tipsCache.get(realDir);
  if (
    cached &&
    sameSignature(cached.dirSig, dirSig) &&
    sameFingerprints(cached.entries, entryFingerprints)
  ) {
    tipsCache.delete(realDir);
    tipsCache.set(realDir, cached);
    return cloneTipsCatalog(cached.catalog);
  }

  const parsedCategories: Array<{ name: string; category: TipCategory }> = [];
  let skippedCount = 0;

  for (const entry of entryFingerprints) {
    if (!entry.realFile) {
      skippedCount++;
      continue;
    }
    try {
      const raw = JSON.parse(readFileSync(entry.realFile, 'utf8'));
      const parsed = tipCategoryFileSchema.safeParse(raw);
      if (!parsed.success) {
        console.warn(`生活手册文件校验失败: ${entry.name}`);
        skippedCount++;
        continue;
      }
      parsedCategories.push({ name: entry.name, category: parsed.data });
    } catch (error) {
      console.warn(
        `生活手册文件读取失败: ${entry.name}`,
        error instanceof Error ? error.message : String(error),
      );
      skippedCount++;
    }
  }

  parsedCategories.sort(
    (a, b) =>
      a.category.order - b.category.order ||
      a.category.slug.localeCompare(b.category.slug) ||
      a.name.localeCompare(b.name),
  );

  const seenCategories = new Set<string>();
  const seenTipIds = new Set<string>();
  const categories: TipCategory[] = [];
  let totalCount = 0;
  let latestVerifiedAt: string | undefined;

  for (const { name, category } of parsedCategories) {
    if (seenCategories.has(category.slug)) {
      console.warn(`生活手册分类重复，已跳过: ${category.slug} (${name})`);
      skippedCount += category.tips.length;
      continue;
    }
    seenCategories.add(category.slug);

    const acceptedTips: TipItem[] = [];
    for (const tip of category.tips) {
      if (seenTipIds.has(tip.id)) {
        console.warn(`生活手册条目 id 重复，已跳过: ${tip.id} (${name})`);
        skippedCount++;
        continue;
      }
      seenTipIds.add(tip.id);
      for (const source of tip.sources) {
        if (!latestVerifiedAt || source.verifiedAt > latestVerifiedAt) {
          latestVerifiedAt = source.verifiedAt;
        }
      }
      acceptedTips.push(tip);
    }

    if (acceptedTips.length > 0) {
      categories.push({ ...category, tips: acceptedTips });
      totalCount += acceptedTips.length;
    }
  }

  const catalog: TipsCatalog = {
    available: true,
    categories,
    totalCount,
    skippedCount,
  };
  if (latestVerifiedAt !== undefined) {
    catalog.latestVerifiedAt = latestVerifiedAt;
  }

  if (tipsCache.size >= TIPS_CACHE_LIMIT) {
    const oldest = tipsCache.keys().next().value;
    if (oldest !== undefined) tipsCache.delete(oldest);
  }
  tipsCache.set(realDir, {
    dirSig,
    entries: entryFingerprints,
    catalog,
  });

  return cloneTipsCatalog(catalog);
}
