import {
  DateStringSchema, FavoritesStoreSchema, SafeIdSchema,
  type FavoriteEntry, type RadarItem,
} from '../domain/schemas.js';
import {
  readJsonValidatedCachedSync,
  withValidatedJson,
  writeJsonAtomicSync,
} from '../storage/atomic-json.js';
import type { RadarStore } from '../storage/store.js';

export async function findEditionItem(
  editions: Pick<RadarStore, 'listEditionDates' | 'getEdition' | 'getLatestEditionDate'>,
  itemId: string,
  editionDate?: string,
): Promise<{ item: RadarItem; editionDate: string } | undefined> {
  const targetDate = editionDate
    ? DateStringSchema.parse(editionDate)
    : await editions.getLatestEditionDate();

  if (targetDate) {
    const edition = await editions.getEdition(targetDate);
    const match = edition?.items.find((item) => item.itemId === itemId);
    if (match) return { item: match, editionDate: targetDate };
  }

  const dates = await editions.listEditionDates();
  for (const d of dates) {
    if (d === targetDate) continue;
    const ed = await editions.getEdition(d);
    const match = ed?.items.find((item) => item.itemId === itemId);
    if (match) return { item: match, editionDate: d };
  }
  return undefined;
}

const emptyFavorites = () => ({ version: 1 as const, favorites: [] });

// 收藏保存加入时的完整快照。同一期重新生成不会改变已收藏的内容。
export class Favorites {
  constructor(
    private readonly favoritesFile: string,
    private readonly editions: Pick<RadarStore, 'listEditionDates' | 'getEdition' | 'getLatestEditionDate'>,
  ) {}

  async list(): Promise<FavoriteEntry[]> {
    const store = readJsonValidatedCachedSync(this.favoritesFile, FavoritesStoreSchema, emptyFavorites);
    return [...store.favorites].sort((a, b) => b.favoritedAt.localeCompare(a.favoritedAt));
  }

  async add(itemId: string, editionDate?: string): Promise<FavoriteEntry> {
    const safeItemId = SafeIdSchema.parse(itemId);
    const found = await findEditionItem(this.editions, safeItemId, editionDate);

    if (!found) {
      throw new Error(`未找到可收藏条目: ${safeItemId}`);
    }

    const entry: FavoriteEntry = {
      itemId: found.item.itemId,
      eventKey: found.item.eventKey,
      editionDate: found.editionDate,
      favoritedAt: new Date().toISOString(),
      item: found.item,
    };

    return withValidatedJson(this.favoritesFile, FavoritesStoreSchema, emptyFavorites, (store) => {
      const existing = store.favorites.find((f) => f.itemId === entry.itemId);
      if (existing) {
        return existing;
      }
      writeJsonAtomicSync(this.favoritesFile, {
        version: 1 as const,
        favorites: [entry, ...store.favorites],
      });
      return entry;
    });
  }

  async remove(itemId: string): Promise<boolean> {
    const safeItemId = SafeIdSchema.parse(itemId);
    return withValidatedJson(this.favoritesFile, FavoritesStoreSchema, emptyFavorites, (store) => {
      const filtered = store.favorites.filter((f) => f.itemId !== safeItemId);
      if (filtered.length === store.favorites.length) {
        return false;
      }
      writeJsonAtomicSync(this.favoritesFile, {
        version: 1 as const,
        favorites: filtered,
      });
      return true;
    });
  }
}
