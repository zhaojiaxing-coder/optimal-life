import { chmodSync, closeSync, existsSync, mkdirSync, openSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { SHELF_VOTES } from '@/lib/api-contracts';
import { outside, transaction } from '../storage/database';
import type { Assessment, Candidate } from './ranking';
import type { Article } from './service';

const storedFeaturesSchema = z.object({
  title: z.string().default(''),
  topic: z.string().default(''),
  concept: z.string().default(''),
  signals: z.array(z.string()).default([]),
});
const storedVoteSchema = z.enum(SHELF_VOTES).nullable();

export const labels = {
  useful: '很有收获',
  save: '多看这类选题',
  known: '已经知道',
  shallow: '内容太浅',
  later: '暂时不感兴趣',
} as const;
export type Vote = keyof typeof labels;
export function features(a: Article, review?: Assessment) {
  return {
    digest: a.digest,
    title: a.title,
    topic: a.topic,
    concept: review?.concept ?? '',
    signals: review?.signals ?? [],
  };
}
type Features = ReturnType<typeof features>;
export type Entry = Features & { vote: Vote | null; revision: number; updated: number };
export type Feedback = ReadonlyMap<string, Entry>;
const day = 86400000;
const file = (dir: string) => outside(join(dir, 'preferences.sqlite'));
export function feedback(dir: string): Feedback {
  const path = file(dir);
  if (!existsSync(path)) return new Map();
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    db.exec('PRAGMA busy_timeout=3000');
    const records = db.prepare('SELECT * FROM feedback ORDER BY updated DESC,digest').all();
    const map = new Map<string, Entry>();
    for (const r of records) {
      const voteParsed = storedVoteSchema.safeParse(r.vote);
      if (!voteParsed.success) continue;
      let rawFeatures: unknown;
      try {
        rawFeatures = JSON.parse(String(r.features));
      } catch {
        console.warn('跳过损坏的反馈记录', String(r.digest));
        continue;
      }
      const featParsed = storedFeaturesSchema.safeParse(rawFeatures);
      if (!featParsed.success) continue;
      const digest = String(r.digest);
      const updated = Number(r.updated);
      const revision = Number(r.revision);
      if (!Number.isFinite(updated) || !Number.isFinite(revision)) continue;
      map.set(digest, {
        ...featParsed.data,
        digest,
        vote: voteParsed.data,
        updated,
        revision,
      });
    }
    return map;
  } finally {
    db.close();
  }
}
export class Conflict extends Error {}
export function changeFeedback(
  dir: string,
  article: Features,
  vote: Vote | null,
  expected: number,
  now = Date.now(),
) {
  const path = file(dir);
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  closeSync(openSync(path, 'a', 0o600));
  chmodSync(path, 0o600);
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;');
    return transaction(db, () => {
      db.exec(`CREATE TABLE IF NOT EXISTS feedback(
      digest TEXT PRIMARY KEY, features TEXT NOT NULL, vote TEXT CHECK(vote IN ('useful','save','known','shallow','later')),
      revision INTEGER NOT NULL, updated INTEGER NOT NULL)`);
      const current = db
        .prepare('SELECT vote,revision,updated FROM feedback WHERE digest=?')
        .get(article.digest);
      const revision = Number(current?.revision ?? 0);
      const expired = vote === 'later' && current && now - Number(current.updated) >= 30 * day;
      if (current?.vote === vote && ((expected === revision && !expired) || expected === revision - 1))
        return revision;
      if (expected !== revision) throw new Conflict('反馈已更新，请刷新后再选');
      if (!current && !vote) return 0;
      // Tombstones prevent delayed writes from resurrecting an undone vote.
      db.prepare(
        `INSERT INTO feedback VALUES(?,?,?,?,?) ON CONFLICT(digest) DO UPDATE SET
       features=excluded.features,vote=excluded.vote,revision=excluded.revision,updated=excluded.updated`,
      ).run(article.digest, JSON.stringify(vote ? article : {}), vote, revision + 1, now);
      return revision + 1;
    });
  } finally {
    db.close();
  }
}
export const active = (e: Entry, now: number) =>
  !!e.vote && (e.vote !== 'later' || now - e.updated < 30 * day);

function terms(s: string) {
  const words = new Set<string>();
  for (const w of s.toLowerCase().match(/[\p{Script=Han}]+|[a-z0-9]{3,}/gu) ?? []) {
    if (/^[a-z0-9]/.test(w)) {
      if (
        ![
          'the',
          'for',
          'and',
          'what',
          'how',
          'are',
          'with',
          'from',
          'your',
          'this',
          'that',
          'about',
        ].includes(w)
      )
        words.add(w);
    } else for (let i = 1; i < w.length; i++) words.add(w.slice(i - 1, i + 1));
  }
  return words;
}
// Small bilingual vocabulary for concepts that are lost in literal title matching.
// Always compare within a topic. Broad words like 基金 alone carry no similarity.
const facets = [
  /费用|收费|费率|管理费|申购费|赎回费|\bfees?\b|expense ratio/i,
  /优先股|preferred stock/i,
  /财务报表|资产负债表|利润表|现金流量表|financial statements?/i,
  /加权指数|指数基金|追踪指数|index funds?/i,
  /利率|interest rates?/i,
  /货币|纸币|电子货币|what is money/i,
  /分散风险|风险分散|分散投资|diversification/i,
  /确认偏误|确认偏差|confirmation bias/i,
  /从众|群体压力|conformity/i,
  /步行|身体活动|体力活动|physical activity/i,
  /睡眠|失眠|sleep/i,
  /模型部署|本地运行|本地推理|local llms?/i,
  /表示学习|特征提取|representation learning/i,
];
function keys(f: Features) {
  const text = f.concept + ' ' + f.title.split(/[|–]/)[0];
  const words = terms(text);
  facets.forEach((re, i) => {
    if (re.test(text)) words.add('#' + i);
  });
  return words;
}
function related(a: Set<string>, b: Set<string>) {
  let overlap = 0;
  for (const w of a)
    if (b.has(w)) {
      if (w.startsWith('#')) return true;
      overlap++;
    }
  return overlap >= 2 && overlap / Math.min(a.size, b.size) >= 0.32;
}

export function learner(history: Feedback, now: number) {
  const groups = new Map<string, Array<{ entry: Entry; words: Set<string> }>>();
  for (const entry of history.values()) {
    if (!active(entry, now)) continue;
    if (!groups.has(entry.topic)) groups.set(entry.topic, []);
    groups.get(entry.topic)!.push({ entry, words: keys(entry) });
  }
  return ({ article, review }: Candidate) => {
    const own = history.get(article.digest);
    const rated = !!own && active(own, now);
    const words = keys(features(article, review));
    const reasons = new Set<string>();
    let delta = 0,
      deferred = false;
    for (const { entry: e, words: previous } of groups.get(article.topic) ?? []) {
      if (e.digest === article.digest) continue;
      const weight = 2 ** (-Math.max(0, now - e.updated) / (90 * day));
      const close = related(words, previous);
      let amount = 0;
      if (e.vote === 'useful' || e.vote === 'save') {
        const method = e.signals.some(
          (s) => (s === '方法' || s === '对照' || s === '示例') && review.signals.includes(s),
        );
        amount = 1 + (close ? 4 : 0) + (method ? 2 : 0);
        reasons.add(
          close ? '与你认可的选题相近' : method ? '沿用了你喜欢的讲解方式' : '同方向有过正面反馈',
        );
      } else if (e.vote === 'shallow') {
        const depth = review.support + review.insight;
        amount = depth >= 7 ? 4 : depth <= 5 ? -4 : 0;
        if (amount) reasons.add(amount > 0 ? '同方向优先论据更充分的内容' : '同方向减少浅层讲解');
      } else if (close) {
        if (now - e.updated < 30 * day) deferred = true;
        amount = e.vote === 'later' ? -10 : -8;
        reasons.add(e.vote === 'later' ? '暂时少看相近选题' : '减少已知知识点的重复');
      }
      delta += weight * amount;
    }
    const adjustment = Math.max(-12, Math.min(12, Math.round(delta)));
    return {
      rated,
      deferred,
      adjustment,
      explanation: adjustment || deferred ? [...reasons].join('，') : '',
    };
  };
}
