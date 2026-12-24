import type { APIRoute } from 'astro';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ShelfVoteSchema, type ShelfVoteResponse } from '@/lib/api-contracts';
import { home, outside } from '@server/storage/database';
import { readShelfIndex } from '../catalog-query';
import { reader } from '@server/sources/reader';
import { feedback, features, changeFeedback, Conflict } from '@server/sources/preferences';
import { rankedArticles } from '@server/sources/ranking';
import { topics } from '@server/sources/catalog';
import { SHELF_THEME_CSS, SURFACE_COLORS, THEME_PREPAINT_SCRIPT } from '@/lib/theme-colors';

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
  } catch (error) {
    console.warn('选题书架读取失败', error);
    const p = SURFACE_COLORS.personal;
    const html = `<!doctype html><html lang="zh-Hans" data-theme="auto"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>选题书架暂不可用 · 高品质生活</title><script>${THEME_PREPAINT_SCRIPT}</script><style>body{margin:auto;padding:5vh 5vw 15vh;max-width:46rem;color:${p.lightInk};background:${p.lightBg};font:18px/1.8 system-ui}h1{font-family:Georgia,Songti SC,serif;font-size:2rem}a{color:${p.lightAccent};text-underline-offset:4px}small{color:${p.lightMuted}}${SHELF_THEME_CSS}</style></head><body><a class="skip-link" href="#main-content">跳至正文</a><main id="main-content" tabindex="-1"><small>高品质生活 · 私人采编</small><h1>选题书架暂不可用</h1><p>请检查来源库，首次使用请先运行 <code>pnpm run sources</code> 和 <code>pnpm run rank</code>。</p><p><a href="/">返回今日日刊</a></p></main></body></html>`;
    return new Response(html, {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
};

export const POST: APIRoute = async ({ request }) => {
  const parsed = ShelfVoteSchema.safeParse(await request.json().catch(() => null));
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
    const responseBody: ShelfVoteResponse = { revision: next };
    return new Response(JSON.stringify(responseBody), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(null, { status: error instanceof Conflict ? 409 : 503 });
  }
};
