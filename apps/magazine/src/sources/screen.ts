import { feedback } from './preferences';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { jobs } from './catalog';
import { channels } from './channels';
import { matchLink } from './discovery';
import { extract, host, HttpError, readUrl, promotesProducts, type Article } from './service';
import {
  checkedReview,
  evaluateByRules,
  modelInput,
  assess,
  cacheKey,
  rank,
  RULE_MODEL,
  sample,
  type Assessment,
  type Candidate,
} from './ranking';
import { createLlmClient, LlmError, resolveLlmConfig, type ScreeningModel } from './llm-client';

function store(path: string, data: unknown) {
  const temp = path + '.' + process.pid + '.tmp';
  writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  renameSync(temp, path);
}
function original(a: Article) {
  const fixed = jobs.find((j) => j.url === a.url);
  if (fixed) return fixed;
  const c = channels.find((c) => c.url === a.discovery?.channel);
  if (c && a.discovery) return matchLink(c, { url: a.url, title: a.discovery.title });
}

export interface ScreenOptions {
  offline?: boolean;
  rulesOnly?: boolean;
  root?: string;
  createModel?: () => ScreeningModel | undefined;
  paused?: Set<string>;
}

export async function screen(
  dir: string,
  articles: Article[],
  excluded: ReadonlyMap<string, string>,
  options: ScreenOptions = {},
) {
  const offline = options.offline ?? false;
  const rulesOnly = options.rulesOnly ?? false;
  const paused = options.paused ?? new Set<string>();
  const resolveModel =
    options.createModel ??
    (() => {
      if (rulesOnly) return undefined;
      const config = resolveLlmConfig(options.root);
      return config ? createLlmClient(config) : undefined;
    });

  const folder = join(dir, 'screening');
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const cooldowns = join(folder, 'retry.json');
  const retry: Record<string, number> = existsSync(cooldowns)
    ? JSON.parse(readFileSync(cooldowns, 'utf8'))
    : {};
  for (const [site, until] of Object.entries(retry)) if (until > Date.now()) paused.add(site);

  const worker = rulesOnly ? undefined : resolveModel();
  const activeModelId = worker?.id ?? RULE_MODEL;

  const rows: Candidate[] = [];
  const skipped: { digest: string; reason: string }[] = [];
  let cached = 0,
    calls = 0,
    ruled = 0,
    fetched = 0,
    apiFatal = false;
  try {
    for (const a of articles) {
      const status = excluded.get(a.digest);
      if (a.stale || status) {
        skipped.push({ digest: a.digest, reason: a.stale ? '最近核查失败' : status! });
        continue;
      }
      const key = cacheKey(a, activeModelId);
      const file = join(folder, key + '.json');
      const job = original(a);
      try {
        if (
          !job ||
          job.publisher !== a.publisher ||
          job.topic !== a.topic ||
          !job.titleMatch.test(a.title)
        )
          throw new Error('来源与清单不符');
        if (existsSync(file)) {
          let record;
          try {
            record = JSON.parse(readFileSync(file, 'utf8'));
          } catch {
            /* recompute corrupted cache */
          }
          if (record) {
            const review = checkedReview(a, record.review);
            if (
              record.key === key &&
              record.digest === a.digest &&
              record.model === activeModelId &&
              review
            ) {
              rows.push({ article: a, review });
              cached++;
              continue;
            }
          }
        }
        if (worker && apiFatal) throw new Error('外部模型暂不可用');
        if (!a.body && (offline || paused.has(host(a)))) throw new Error('原站暂缓');
        let body = a.body;
        if (!body) {
          fetched++;
          const page = await readUrl(a.url);
          if (!page) throw new Error('原站为空');
          const check = extract(job, page.text);
          if (check.article.digest !== a.digest || check.article.title !== a.title)
            throw new Error('原作有变，请刷新来源');
          body = check.content;
        }
        if (promotesProducts(a.title) || (/股票|基金|金融/.test(a.topic) && promotesProducts(body)))
          throw new Error('疑似投资推介');
        const excerpts = sample(body);
        if (!excerpts.length) throw new Error('可用段落不足');

        let review: Assessment | undefined;
        if (!worker) {
          review = evaluateByRules(a, excerpts);
          ruled++;
        } else {
          for (let attempt = 0; attempt < 2; attempt++) {
            calls++;
            try {
              // For long copied passages retry with a smaller, verbatim window.
              const window =
                attempt === 0
                  ? excerpts
                  : excerpts.slice(0, 5).map((p) => ({ ...p, text: p.text.slice(0, 230) }));
              const output = await worker.infer(modelInput(a, window), attempt > 0);
              review = assess(a, window, output);
              break;
            } catch (e) {
              if (e instanceof LlmError && e.fatal) {
                apiFatal = true;
                throw e;
              }
              if (attempt === 1)
                throw new Error(
                  e instanceof Error && (e.message === '原文定位不匹配' || e instanceof LlmError)
                    ? e.message
                    : '模型输出未通过检查',
                );
            }
          }
        }
        if (!review) throw new Error('未通过初审');
        store(file, {
          key,
          model: activeModelId,
          at: new Date().toISOString(),
          digest: a.digest,
          review,
        });
        rows.push({ article: a, review });
        console.log(
          a.digest.slice(0, 10),
          a.topic,
          review.source === 'rules' ? '规则初筛' : review.verification ? '需专项核实' : '已初审',
        );
      } catch (e) {
        if (e instanceof HttpError && ([401, 403, 429].includes(e.status) || e.after)) {
          const wait = e.after;
          paused.add(host(a));
          retry[host(a)] =
            wait && /^\d+$/.test(wait)
              ? Date.now() + Number(wait) * 1000
              : Date.parse(wait || '') || Date.now() + 3600000;
          store(cooldowns, retry);
        }
        const reason = e instanceof Error ? e.message : '初审失败';
        console.warn(a.digest.slice(0, 10), reason);
        skipped.push({ digest: a.digest, reason });
      }
    }
  } finally {
    worker?.close();
  }
  const result = rank(rows, feedback(dir));
  const report = {
    at: new Date().toISOString(),
    model: activeModelId,
    cached,
    calls,
    ruled,
    fetched,
    skipped,
    ranked: result.map(({ article, ...row }) => {
      const itemModel = row.review.source === 'rules' ? RULE_MODEL : activeModelId;
      return {
        key: cacheKey(article, itemModel),
        model: itemModel,
        digest: article.digest,
        topic: article.topic,
        title: article.title,
        url: article.url,
        ...row,
      };
    }),
  };
  store(join(dir, 'ranking.json'), report);
  return report;
}
