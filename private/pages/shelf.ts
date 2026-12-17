import type { APIRoute } from 'astro';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { home, outside } from '../../src/storage/database';
import { readShelfIndex } from '../library-index';
import { reader } from '../../scripts/sources/reader';
import { feedback, features, changeFeedback, Conflict } from '../../scripts/sources/preferences';
import { rankedArticles } from '../../scripts/sources/ranking';
import { topics } from '../../scripts/sources/catalog';

const update = z
  .object({
    digest: z.string().regex(/^[a-f0-9]{64}$/),
    revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    vote: z.enum(['useful', 'save', 'known', 'shallow', 'later']).nullable(),
  })
  .strict();

function shelf() {
  const { dir, articles, latest } = readShelfIndex(home());
  const file = outside(join(dir, 'ranking.json'));
  const report = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;
  return { dir, articles, report, latest };
}

export const GET: APIRoute = () => {
  try {
    const { dir, articles, report, latest } = shelf();
    const history = feedback(dir);
    const now = Date.now();
    const rows = rankedArticles(articles, report, history, now);
    return new Response(
      reader(articles, Object.keys(topics), latest, rows, { history, live: true, now }),
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  } catch {
    const html = `<!doctype html><html lang="zh-Hans" data-theme="auto"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>选题书架暂不可用 · 高品质生活</title><script>(function(){try{var t=localStorage.getItem('ol:theme');if(t==='light'||t==='dark'||t==='auto')document.documentElement.dataset.theme=t;}catch(e){}})();</script><style>body{margin:auto;padding:5vh 5vw 15vh;max-width:46rem;color:#222923;background:#f9f7f1;font:18px/1.8 system-ui}h1{font-family:Georgia,Songti SC,serif;font-size:2rem}a{color:#08766b;text-underline-offset:4px}small{color:#596159}html[data-theme='dark'] body{background:#152126;color:#e2ebf1;color-scheme:dark}html[data-theme='dark'] small{color:#a4b8be}html[data-theme='dark'] a{color:#70d8cb}@media(prefers-color-scheme:dark){html:not([data-theme='light']) body{background:#152126;color:#e2ebf1;color-scheme:dark}html:not([data-theme='light']) small{color:#a4b8be}html:not([data-theme='light']) a{color:#70d8cb}}</style></head><body><main><small>高品质生活 · 私人采编</small><h1>选题书架暂不可用</h1><p>请检查来源库，首次使用请先运行 <code>pnpm run sources</code> 和 <code>pnpm run rank</code>。</p><p><a href="/">返回今日日刊</a></p></main></body></html>`;
    return new Response(html, {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
};

export const POST: APIRoute = async ({ request }) => {
  const parsed = update.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { digest, vote, revision } = parsed.data;
  try {
    const { dir, articles, report } = shelf();
    const article = articles.find((a) => a.digest === digest);
    const previous = feedback(dir).get(digest);
    if (!article && (!previous || vote !== null)) return new Response(null, { status: 404 });
    if (article?.stale && vote !== null) return new Response(null, { status: 409 });
    const input = article ? features(article, rankedArticles([article], report)[0]?.review) : previous!;
    const next = changeFeedback(dir, input, vote, revision);
    return new Response(JSON.stringify({ revision: next }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(null, { status: error instanceof Conflict ? 409 : 503 });
  }
};
