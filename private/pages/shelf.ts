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
    return new Response(
      '书架暂不可用。请检查来源库，首次使用请先运行 pnpm run sources 和 pnpm run rank。',
      { status: 503 },
    );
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
