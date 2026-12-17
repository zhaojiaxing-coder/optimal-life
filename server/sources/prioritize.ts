import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { openLibrary, outside } from '../storage/database';
import { candidates, list } from '../editorial/review';
import { sync } from './sync';
import { screen } from './screen';
import { question } from './reader';

export interface PrioritizeOptions {
  offline?: boolean;
  rulesOnly?: boolean;
}

export async function prioritizeSources(root: string, options: PrioritizeOptions = {}) {
  const dir = outside(join(root, 'editorial/sources'));
  const db = existsSync(join(root, 'reading.sqlite')) ? openLibrary(root, false, true) : undefined;
  const excluded = new Map<string, string>();
  try {
    const inventory = list(root);
    for (const [i, c] of candidates(root, db).entries()) {
      if (['已采用', '已有草稿', '待复查'].includes(c.status)) {
        const a = inventory[i];
        if (!a || !a.digest.startsWith(c.id)) throw new Error('来源库已变化，请重试');
        excluded.set(a.digest, c.status);
      }
    }
  } finally {
    db?.close();
  }
  const { articles, paused } = await sync(dir, { offline: true });
  const report = await screen(dir, articles, excluded, {
    root,
    offline: options.offline ?? false,
    rulesOnly: options.rulesOnly ?? false,
    paused,
  });
  await sync(dir, { offline: true });
  const current = new Map(articles.map((a) => [a.digest, a]));
  const picks = report.ranked
    .filter((r) => r.pick)
    .map((r) => ({
      score: r.score,
      topic: r.topic,
      verification: r.review.verification,
      guide: question(current.get(r.digest)!, r.review),
    }));
  return { report, picks };
}
