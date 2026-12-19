import { z } from 'zod';
import {
  DateStringSchema, FavoritesStoreSchema, SAFE_ID_RE,
  type FavoriteEntry, type RadarItem,
} from '../domain/schemas.js';
import { readJsonValidatedSync, withFileMutex, writeJsonAtomicSync } from '../storage/atomic-json.js';
import type { RadarStore } from '../storage/store.js';

// 收藏保存加入时的完整快照。同一期重新生成不会改变已收藏的内容。
export class Favorites {
  constructor(
    private readonly favoritesFile: string,
    private readonly editions: Pick<RadarStore, 'listEditionDates' | 'getEdition' | 'getLatestEditionDate'>,
  ) {}

  private read() {
    return readJsonValidatedSync(this.favoritesFile, FavoritesStoreSchema, () => ({
      version: 1 as const, favorites: [],
    }));
  }

  async list(): Promise<FavoriteEntry[]> {
    return withFileMutex(this.favoritesFile, () => {
      const store = this.read();
      return [...store.favorites].sort((a, b) => b.favoritedAt.localeCompare(a.favoritedAt));
    });
  }

  async add(itemId: string, editionDate?: string): Promise<FavoriteEntry> {
    const safeItemId = z.string().regex(SAFE_ID_RE).parse(itemId);
    const targetDate = editionDate
      ? DateStringSchema.parse(editionDate)
      : await this.editions.getLatestEditionDate();

    let foundItem: RadarItem | undefined;
    let resolvedDate = targetDate;

    if (targetDate) {
      const edition = await this.editions.getEdition(targetDate);
      foundItem = edition?.items.find((item) => item.itemId === safeItemId);
    }

    if (!foundItem) {
      const dates = await this.editions.listEditionDates();
      for (const d of dates) {
        const ed = await this.editions.getEdition(d);
        const match = ed?.items.find((item) => item.itemId === safeItemId);
        if (match) {
          foundItem = match;
          resolvedDate = d;
          break;
        }
      }
    }

    if (!foundItem || !resolvedDate) {
      throw new Error(`未找到可收藏条目: ${safeItemId}`);
    }

    const entry: FavoriteEntry = {
      itemId: foundItem.itemId,
      eventKey: foundItem.eventKey,
      editionDate: resolvedDate,
      favoritedAt: new Date().toISOString(),
      item: foundItem,
    };

    return withFileMutex(this.favoritesFile, () => {
      const store = this.read();
      const existing = store.favorites.find((f) => f.itemId === entry.itemId);
      if (existing) {
        return existing;
      }
      const next = {
        version: 1 as const,
        favorites: [entry, ...store.favorites],
      };
      writeJsonAtomicSync(this.favoritesFile, next);
      return entry;
    });
  }

  async remove(itemId: string): Promise<boolean> {
    const safeItemId = z.string().regex(SAFE_ID_RE).parse(itemId);
    return withFileMutex(this.favoritesFile, () => {
      const store = this.read();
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
