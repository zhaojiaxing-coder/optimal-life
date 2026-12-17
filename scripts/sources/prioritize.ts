import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { home, openLibrary, outside } from '../../src/storage/database';
import { candidates, list } from '../editorial/review';
import { sync } from './sync';
import { screen } from './screen';
import { question } from './reader';

const args = process.argv.slice(2);
if (args.length > 1 || args.some((a) => a !== '--offline'))
  throw new Error('用法 pnpm run rank [--offline]');
const root = home();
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
const report = await screen(
  dir,
  articles,
  excluded,
  join(root, 'models'),
  args.includes('--offline'),
  undefined,
  paused,
);
await sync(dir, { offline: true });
console.log(
  '已初审',
  report.ranked.length,
  '模型调用',
  report.calls,
  '复用',
  report.cached,
  '原站请求',
  report.fetched,
  '跳过',
  report.skipped.length,
);
const current = new Map(articles.map((a) => [a.digest, a]));
for (const r of report.ranked.filter((r) => r.pick)) {
  const guide = question(current.get(r.digest)!, r.review);
  console.log(r.score, r.topic, r.review.verification ? '需专项核实 · ' + guide : guide);
}
if (!report.ranked.length) process.exitCode = 1;
