import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hash } from '@server/sources/service';
import { rank, type Candidate } from '@server/sources/ranking';
import { feedback, changeFeedback, features, type Vote } from '@server/sources/preferences';

// Reading contract: independent preferences, explicit actions only, replace/undo,
// no duplicate weight on a retry and no stale tab overwriting a newer decision.
const dir = mkdtempSync(join(tmpdir(), 'shelf-feedback-'));
const now = Date.UTC(2026, 11, 17);
const day = 86400000;
function item(title: string, topic = '基金', support = 3): Candidate {
  return {
    article: {
      topic,
      title,
      digest: hash(title),
      url: 'https://example.test/' + hash(title),
      publisher: 'test',
      guide: title,
      language: '中文',
      characters: 800,
      fetchedAt: '2026-12-17',
    },
    review: {
      concept: title,
      reason: '读完如何比较不同选择？',
      limit: '样本只适用于特定条件。',
      paragraph: 1,
      sampled: 2,
      anchor: undefined,
      anchorHash: hash(title),
      verification: true,
      promotion: false,
      transfer: 3,
      insight: 3,
      support,
      signals: support > 2 ? ['方法', '数值'] : [],
    },
  };
}
const source = item('基金持有费用');
const similar = item('如何计算基金持有费用');
const other = item('指数编制规则');
const basic = item('基金入门常识', '基金', 2);
const deep = item('流动性与申赎的机制', '基金', 4);
const food = item('合理膳食', '养生健身');
const list = [source, similar, other, basic, deep, food];
const baseline = rank(list);
const feature = features(source.article, source.review);
function evaluate(at = now) {
  return rank(list, feedback(dir), at);
}
function row(c: Candidate, at = now) {
  return evaluate(at).find((r) => r.article.digest === c.article.digest)!;
}
function vote(value: Vote | null, revision: number, at = now) {
  return changeFeedback(dir, feature, value, revision, at);
}
try {
  assert.deepEqual(evaluate(), baseline);
  assert.equal(vote('useful', 0), 1);
  const prefsFile = join(dir, 'preferences.sqlite');
  assert.equal(statSync(prefsFile).mode & 0o777, 0o600);
  const checkDb = new DatabaseSync(prefsFile, { readOnly: true });
  try {
    assert.equal(checkDb.prepare('PRAGMA journal_mode').get()?.journal_mode, 'wal');
  } finally {
    checkDb.close();
  }
  assert.equal(vote('useful', 0, now + day), 1);
  assert.equal(feedback(dir).size, 1);
  assert.ok(!row(source).pick);
  assert.ok(row(similar).adjustment > row(other).adjustment);
  assert.ok(row(similar).adjustment > 0);
  assert.equal(row(food).adjustment, 0);
  assert.ok(row(similar, now + 300 * day).adjustment < row(similar).adjustment);
  assert.throws(() => vote('later', 0), /已更新/);
  assert.equal(vote('known', 1), 2);
  assert.ok(row(similar).adjustment < 0);
  assert.equal(row(other).adjustment, 0);
  // Observed headlines: a shared generic word like 基金 is insufficient,
  // but fee vocabulary should transfer across Chinese/English headlines.
  const fees = item('为什么你应留意基金收费');
  const distinct = item('计算基金的价值');
  const adjacent = rank([fees, distinct], feedback(dir), now);
  assert.ok(adjacent.find((r) => r.article === fees.article)!.adjustment < 0);
  assert.equal(adjacent.find((r) => r.article === distinct.article)!.adjustment, 0);
  assert.equal(rank([similar], feedback(dir), now)[0]!.pick, false);
  assert.equal(rank([similar], feedback(dir), now + 31 * day)[0]!.pick, true);
  assert.equal(vote('shallow', 2), 3);
  assert.ok(row(deep).adjustment > 0);
  assert.ok(row(basic).adjustment < 0);
  assert.equal(row(food).adjustment, 0);
  assert.equal(vote('later', 3), 4);
  assert.ok(row(similar).adjustment < 0);
  assert.equal(row(other).adjustment, 0);
  assert.deepEqual(evaluate(now + 31 * day), baseline);
  assert.equal(vote('save', 4), 5);
  assert.ok(row(similar).adjustment > 0);
  assert.equal(vote(null, 5), 6);
  assert.deepEqual(evaluate(), baseline);
  assert.throws(() => vote('save', 0), /已更新/);
  assert.equal(vote('save', 6), 7);
  for (let i = 0; i < 15; i++) {
    const a = item('基金持有费用详解' + i);
    changeFeedback(dir, features(a.article, a.review), 'useful', 0, now);
  }
  assert.ok(row(similar).adjustment <= 12);
  const weak = item('基金持有费用简介', '基金', 2);
  weak.review.transfer = 1;
  weak.review.insight = 3;
  const ad = item('基金持有费用推广');
  ad.review.promotion = true;
  const low = rank([weak, ad], feedback(dir), now);
  assert.ok(low.some((r) => r.score < 60 && r.priority >= 60));
  assert.ok(low.every((r) => !r.pick));
  assert.equal(row(similar).review.verification, true);
  const limited = features(food.article, food.review);
  assert.equal(changeFeedback(dir, limited, 'later', 0, now), 1);
  assert.equal(changeFeedback(dir, limited, 'later', 1, now + 31 * day), 2);
  assert.equal(row(food, now + 31 * day).rated, true);
  console.log('反馈测试通过，含冷启动、逐条改选与撤销、重试冲突、衰减、细分兴趣与质量底线。');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
