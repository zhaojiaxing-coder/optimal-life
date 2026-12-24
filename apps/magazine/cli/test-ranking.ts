import assert from 'node:assert/strict';
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { jobs } from '@server/sources/catalog';
import { hash, type Article, parseArticle } from '@server/sources/service';
import {
  assess,
  cacheKey,
  checkedReview,
  DEFAULT_AI_MODEL,
  evaluateByRules,
  modelInput,
  rank,
  rankedArticles,
  RULE_MODEL,
  sample,
  type Assessment,
} from '@server/sources/ranking';
import { createLlmClient, LlmError, resolveLlmConfig } from '@server/sources/llm-client';
import { screen } from '@server/sources/screen';
import { reader } from '@server/sources/reader';

// Reader requirements: the model may suggest a reading priority, never release a
// draft, invent evidence or convert promotional advice into stock education.
const article: Article = {
  title: 'Decision Making',
  topic: '认知偏差与决策',
  url: 'https://example.org/a',
  guide: '如何减少会议中的信息损失？',
  publisher: '示例',
  language: '英文',
  characters: 580,
  digest: hash('v1'),
  fetchedAt: new Date().toISOString(),
  body: 'The group can vote privately before the meeting starts to avoid influence from the first speaker.\n\nA private vote helps reveal ideas that have not yet been discussed by the chair or the other members.',
};
const valid = {
  reason: '比较独立投票和公开表态，观察发言顺序如何影响集体判断。',
  limit: '需要看组织里不同成员是否真的能独立表达意见。',
  concept: '独立投票',
  evidence: 1,
  anchor: 'vote privately',
  transfer: 4,
  insight: 3,
  support: 2,
  risk: 'ordinary',
  promotion: false,
};
const excerpts = sample(article.body!);
const assessment = assess(article, excerpts, valid);
assert.equal(assessment.paragraph, 1);
assert.equal(assessment.source, 'ai');
assert.equal(assessment.verification, false);
assert.ok(assess({ ...article, topic: '基金' }, excerpts, valid).verification);
assert.ok(assess(article, excerpts, { ...valid, risk: 'important' }).verification);
for (const bad of [
  { reason: '本段能帮助回答什么具体问题？' },
  { evidence: 77 },
  { anchor: 'made up evidence' },
  { transfer: 9 },
  { reason: '立即买入这只股票，保证收益。' },
  { approved: true },
]) {
  assert.throws(() => assess(article, excerpts, { ...valid, ...bad }));
}
assert.notEqual(cacheKey(article), cacheKey({ ...article, body: article.body + ' changed' }));
assert.notEqual(cacheKey(article), cacheKey({ ...article, digest: hash('v2') }));
assert.notEqual(cacheKey(article, 'deepseek-flash@low'), cacheKey(article, 'deepseek-flash@medium'));
assert.equal(cacheKey(article), cacheKey({ ...article, fetchedAt: 'tomorrow' }));

const other = (name: string, topic: string, review: Assessment) => ({
  article: { ...article, topic, digest: hash(name), url: 'https://' + name + '.test' },
  review,
});
const top = other('a', '认知偏差与决策', assessment);
const weak = other(
  'b',
  '沟通与谈判',
  assess(article, excerpts, { ...valid, transfer: 1, insight: 1, support: 1 }),
);
const near = other('near', '人情世故', assessment);
const ad = other('ad', '股票', assess(article, excerpts, { ...valid, promotion: true }));
const stale = other('stale', '基金', assessment);
stale.article.stale = true;
const result = rank([weak, top, near, ad, stale]);
assert.equal(result.filter((r) => r.pick).length, 1);
assert.ok(result.find((r) => r.pick)?.score! > result.find((r) => r.article === weak.article)?.score!);
assert.ok(!result.some((r) => r.pick && [ad.article, stale.article].includes(r.article)));
assert.ok(result.some((r) => r.similar));

// A claim without a worked example or explicit comparison cannot earn the
// maximum support grade just because the model generated a 4.
const generous = assess(article, excerpts, { ...valid, support: 4 });
assert.ok(generous.support < 4);
// A reusable method should outrank an equally rated bare assertion. A single
// word such as "first" alone is not enough to claim a worked method.
const method = other('method', top.article.topic, { ...assessment, signals: ['示例', '方法'] });
const contested = rank([top, method]);
assert.equal(contested[0]!.article.digest, method.article.digest);
assert.equal(contested[0]!.transfer, 4);
assert.ok(contested[1]!.transfer < 4);
assert.equal(contested.filter((r) => r.pick).length, 1);
assert.equal(assess({ ...article, body: undefined }, excerpts, valid).anchor, undefined);

// Keep the shelf useful even when a single publisher dominates the feed.
const many = Array.from('甲乙丙丁戊己庚辛壬癸', (word, i) => {
  const candidate = other(String(i), word, { ...assessment, concept: word + word });
  if (i < 4) candidate.article.url = 'https://one.example/' + i;
  return candidate;
});
const shortlist = rank(many).filter((r) => r.pick);
assert.equal(shortlist.length, 7);
assert.ok(shortlist.filter((r) => r.article.url.startsWith('https://one.example/')).length <= 2);
assert.equal(rank([weak]).filter((r) => r.pick).length, 0);

const plan = { ranked: [{ key: cacheKey(article), review: assessment, score: 999 }] };
assert.equal(rankedArticles([article], plan).length, 1);
assert.ok(rankedArticles([article], plan)[0]!.score < 100);
assert.equal(rankedArticles([{ ...article, body: article.body + ' edit' }], plan).length, 0);
assert.equal(rankedArticles([{ ...article, stale: true }], plan).length, 0);
assert.deepEqual(Object.keys(modelInput(article, excerpts)).sort(), [
  'excerpts',
  'guide',
  'title',
  'topic',
]);

// Deterministic TS rules layer tests.
const cueRichBody =
  'First, calculate the total annual fee by dividing cost by assets. For example, a 1.5% fee compared with 0.2% compounds sharply over 20 years.';
const cueRich: Article = {
  ...article,
  topic: 'AI',
  guide: 'Check',
  characters: 1800,
  digest: hash(cueRichBody),
  body: cueRichBody,
};
const cuePoorBody =
  'People often talk about productivity habits at work and share general reflections without showing concrete numbers or steps.';
const cuePoor: Article = {
  ...article,
  topic: 'AI',
  guide: '如何看待日常习惯与工作状态？',
  characters: 300,
  digest: hash(cuePoorBody),
  body: cuePoorBody,
};
const richRule = evaluateByRules(cueRich, sample(cueRichBody));
const poorRule = evaluateByRules(cuePoor, sample(cuePoorBody));
assert.equal(richRule.source, 'rules');
assert.ok(checkedReview(cueRich, richRule));
assert.ok(checkedReview(cuePoor, poorRule));
const ruleRanked = rank([
  { article: cuePoor, review: poorRule },
  { article: cueRich, review: richRule },
]);
assert.equal(ruleRanked[0]!.article.digest, cueRich.digest);
assert.ok(ruleRanked[0]!.score > ruleRanked[1]!.score);
assert.equal(ruleRanked[0]!.pick, true);
assert.equal(ruleRanked[1]!.pick, false);
const promoRule = evaluateByRules(
  { ...article, topic: '基金', title: '必买基金排行与推荐买入' },
  sample(article.body!),
);
assert.equal(promoRule.promotion, true);
assert.equal(rank([{ article, review: promoRule }])[0]!.score, 0);

const book = jobs.find((j) => j.format === 'saylor' && j.topic === '认知偏差与决策')!;
const actual: Article = {
  ...article,
  url: book.url,
  publisher: book.publisher,
  title: 'Faulty Decision Making',
  license: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
  basis: book.licensePage,
};
const dir = mkdtempSync(join(tmpdir(), 'rank-'));
const envDir = mkdtempSync(join(tmpdir(), 'ai-env-'));
const originalFetch = globalThis.fetch;
let network = 0,
  calls = 0;
try {
  globalThis.fetch = async () => {
    network++;
    throw new Error('禁止网络');
  };
  const fake = () => ({
    id: DEFAULT_AI_MODEL,
    infer: async () => {
      calls++;
      return valid;
    },
    close: () => {},
  });
  const first = await screen(dir, [actual], new Map(), { offline: true, createModel: fake });
  assert.equal(first.ranked.length, 1);
  assert.equal(first.model, DEFAULT_AI_MODEL);
  const page = reader([actual], [actual.topic], [], rankedArticles([actual], first));
  assert.ok(page.includes('值得先读') && page.includes(valid.limit) && page.includes(valid.anchor));
  assert.ok(!page.includes('本机 AI'));
  const replay = await screen(dir, [actual], new Map(), { offline: true, createModel: fake });
  assert.equal(replay.cached, 1);
  assert.equal(calls, 1);
  assert.equal(
    (
      await screen(dir, [actual], new Map([[actual.digest, '已采用']]), {
        offline: true,
        createModel: fake,
      })
    ).ranked.length,
    0,
  );
  const file = join(dir, 'screening', cacheKey(actual) + '.json');
  assert.ok(!readFileSync(file, 'utf8').includes('chair or the other members'));
  writeFileSync(file, '{');
  const fixed = await screen(dir, [actual], new Map(), { offline: true, createModel: fake });
  assert.equal(fixed.calls, 1);
  const failed = await screen(dir, [{ ...actual, digest: hash('changed') }], new Map(), {
    offline: true,
    createModel: () => ({ id: DEFAULT_AI_MODEL, infer: async () => ({}), close: () => {} }),
  });
  assert.equal(failed.calls, 2);
  assert.equal(failed.ranked.length, 0);
  assert.equal(network, 0);

  // Rules-only and unconfigured fallback modes.
  const link = jobs.find((j) => j.publisher === '澳大利亚储备银行')!;
  const html =
    '<title>What is Money?</title><body>' +
    Array.from(
      { length: 4 },
      (_, i) => '<p>' + i + ' ' + article.body!.replace('\n\n', ' ') + '</p>',
    ).join('') +
    '</body>';
  const remote = parseArticle(link, html);
  const rulesRun = await screen(dir, [actual, remote], new Map(), {
    offline: true,
    rulesOnly: true,
  });
  assert.equal(rulesRun.model, RULE_MODEL);
  assert.equal(rulesRun.calls, 0);
  assert.equal(rulesRun.ruled, 1);
  assert.equal(rulesRun.ranked.length, 1);
  assert.equal(rulesRun.skipped.length, 1);
  const rulesPage = reader([actual], [actual.topic], [], rankedArticles([actual], rulesRun));
  assert.ok(rulesPage.includes('规则初筛'));

  const rulesReplay = await screen(dir, [actual], new Map(), {
    offline: true,
    createModel: () => undefined,
  });
  assert.equal(rulesReplay.model, RULE_MODEL);
  assert.equal(rulesReplay.cached, 1);
  assert.equal(rulesReplay.ruled, 0);

  // Link-only sources must be checked against the captured version, leave no
  // copied evidence, and honor the site's Retry-After for subsequent runs.
  let response = () => new Response(html);
  globalThis.fetch = async () => {
    network++;
    return response();
  };
  const offline = await screen(dir, [remote], new Map(), { offline: true, createModel: fake });
  assert.equal(offline.fetched, 0);
  assert.equal(offline.ranked.length, 0);
  const online = await screen(dir, [remote], new Map(), { offline: false, createModel: fake });
  assert.equal(online.ranked.length, 1);
  assert.ok(!JSON.stringify(online).includes(valid.anchor));
  assert.ok(
    !readFileSync(join(dir, 'screening', cacheKey(remote) + '.json'), 'utf8').includes(valid.anchor),
  );
  const changed = { ...remote, digest: hash('changed') };
  const mismatch = await screen(dir, [changed], new Map(), { offline: false, createModel: fake });
  assert.equal(mismatch.calls, 0);
  assert.match(mismatch.skipped[0]!.reason, /有变/);
  response = () => new Response('', { status: 429, headers: { 'Retry-After': '60' } });
  await screen(dir, [changed], new Map(), { offline: false, createModel: fake });
  const paused = await screen(dir, [changed, remote], new Map(), {
    offline: false,
    createModel: fake,
  });
  assert.equal(paused.fetched, 0);
  assert.equal(paused.cached, 1);
  assert.equal(network, 3);

  // External OpenAI-compatible client tests.
  assert.equal(resolveLlmConfig(envDir, {}), undefined);
  const realEnv = join(envDir, 'real.env');
  writeFileSync(
    realEnv,
    'OPTIMAL_LIFE_AI_API_KEY=secret-from-symlink\nOPTIMAL_LIFE_AI_MODEL=deepseek-flash\n',
  );
  symlinkSync(realEnv, join(envDir, 'ai.env'));
  assert.equal(resolveLlmConfig(envDir, {}), undefined);
  rmSync(join(envDir, 'ai.env'));
  writeFileSync(
    join(envDir, 'ai.env'),
    '# comment\nOPTIMAL_LIFE_AI_API_KEY="file-secret-key"\nOPTIMAL_LIFE_AI_MODEL=deepseek-flash\nOPTIMAL_LIFE_AI_EFFORT=low\n',
    { mode: 0o644 },
  );
  chmodSync(join(envDir, 'ai.env'), 0o644);
  assert.throws(() => resolveLlmConfig(envDir, {}), /权限过宽/);
  chmodSync(join(envDir, 'ai.env'), 0o600);
  const fromFile = resolveLlmConfig(envDir, {})!;
  assert.equal(fromFile.apiKey, 'file-secret-key');
  assert.equal(fromFile.baseUrl, 'https://api.deepseek.com/v1');
  assert.equal(fromFile.model, 'deepseek-flash');
  assert.equal(fromFile.effort, 'low');
  const fromEnv = resolveLlmConfig(envDir, {
    OPTIMAL_LIFE_AI_API_KEY: 'env-secret-key',
    OPTIMAL_LIFE_AI_EFFORT: 'none',
  })!;
  assert.equal(fromEnv.apiKey, 'env-secret-key');
  assert.equal(fromEnv.effort, 'none');

  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;
  globalThis.fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              reasoning_content: 'chain of thought',
              content: JSON.stringify(valid),
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };
  const client = createLlmClient(fromFile);
  assert.equal(client.id, 'deepseek-flash@low');
  const parsed = await client.infer(modelInput(article, excerpts));
  assert.deepEqual(parsed, valid);
  assert.equal(capturedUrl, 'https://api.deepseek.com/v1/chat/completions');
  assert.equal(
    (capturedInit!.headers as Record<string, string>).Authorization,
    'Bearer file-secret-key',
  );
  const reqBody = JSON.parse(String(capturedInit!.body));
  assert.equal(reqBody.model, 'deepseek-flash');
  assert.equal(reqBody.reasoning_effort, 'low');
  assert.equal(capturedInit!.redirect, 'error');
  assert.deepEqual(reqBody.response_format, { type: 'json_object' });
  assert.equal(reqBody.max_tokens, 2048);

  const noneClient = createLlmClient(fromEnv);
  await noneClient.infer(modelInput(article, excerpts));
  const noneBody = JSON.parse(String(capturedInit!.body));
  assert.equal(noneBody.reasoning_effort, 'none');
  assert.deepEqual(noneBody.thinking, { type: 'disabled' });

  // Redirect responses must be rejected (never followed).
  globalThis.fetch = async (_input, init) => {
    assert.equal(init!.redirect, 'error');
    throw new TypeError('redirect mode is set to error');
  };
  await assert.rejects(() => client.infer(modelInput(article, excerpts)), /redirect/);

  // Chunked response exceeding 1MB without Content-Length must cancel stream and throw LlmError.
  let streamCancelled = false;
  let emitted = 0;
  globalThis.fetch = async () =>
    new Response(
      new ReadableStream<Uint8Array>({
        pull(controller) {
          emitted++;
          controller.enqueue(new Uint8Array(600 * 1024));
          if (emitted >= 5) controller.close();
        },
        cancel() {
          streamCancelled = true;
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  await assert.rejects(
    () => client.infer(modelInput(article, excerpts)),
    (err: unknown) => err instanceof LlmError && /过大/.test(err.message),
  );
  assert.equal(streamCancelled, true);

  // Fatal HTTP 401 never exposes the API key and stops subsequent API calls in screen().
  let apiCalls = 0;
  globalThis.fetch = async () => {
    apiCalls++;
    return new Response('invalid api key file-secret-key', { status: 401 });
  };
  await assert.rejects(
    () => client.infer(modelInput(article, excerpts)),
    (err: unknown) =>
      err instanceof LlmError &&
      err.fatal &&
      err.status === 401 &&
      !err.message.includes('file-secret-key'),
  );
  apiCalls = 0;
  const second = { ...actual, digest: hash('second-article') };
  mkdirSync(join(dir, 'fresh-screen'), { recursive: true });
  const fatalScreen = await screen(join(dir, 'fresh-screen'), [actual, second], new Map(), {
    offline: true,
    createModel: () =>
      createLlmClient({
        apiKey: 'secret-test-key',
        baseUrl: 'https://api.deepseek.com/v1',
        model: 'deepseek-flash',
        effort: 'low',
      }),
  });
  assert.equal(apiCalls, 1);
  assert.equal(fatalScreen.calls, 1);
  assert.equal(fatalScreen.ranked.length, 0);
  assert.equal(fatalScreen.skipped.length, 2);
  assert.ok(!JSON.stringify(fatalScreen).includes('secret-test-key'));

  // Malformed JSON from provider is wrapped as retryable LlmError.
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({ choices: [{ message: { content: '{not-valid-json' } }] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  await assert.rejects(
    () => client.infer(modelInput(article, excerpts)),
    (err: unknown) => err instanceof LlmError && !err.fatal,
  );
  globalThis.fetch = async () => new Response('not-json-body', { status: 200 });
  await assert.rejects(
    () => client.infer(modelInput(article, excerpts)),
    (err: unknown) => err instanceof LlmError && !err.fatal,
  );
} finally {
  globalThis.fetch = originalFetch;
  rmSync(dir, { recursive: true, force: true });
  rmSync(envDir, { recursive: true, force: true });
}
console.log('初审通过，含确定性规则、外部 API、原文定位、推介拦截、复核、缓存失效和选题去重。');
