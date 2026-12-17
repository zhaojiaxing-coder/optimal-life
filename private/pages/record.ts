import type { APIRoute } from 'astro';
import { z } from 'zod';
import { read, study } from '../library';
import { work } from '../../src/storage/read';

const entry = z.object({ slug: z.string(), version: z.string() });
const update = z.discriminatedUnion('kind', [
  entry.extend({ kind: z.literal('favorite'), saved: z.boolean() }),
  entry.extend({ kind: z.literal('progress'), anchor: z.string().max(256).min(1) }),
]);
export const POST: APIRoute = async ({ request }) => {
  const parsed = update.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const input = parsed.data;
  try {
    const item = read((db) => work(db, input.slug, input.version));
    if (!item) return new Response(null, { status: 404 });
    if (
      input.kind === 'progress' &&
      !(
        item.html.includes('id="' + input.anchor + '"') ||
        item.data.photos.some((p) => p.id === input.anchor)
      )
    )
      return new Response(null, { status: 400 });
    study((db) => {
      if (input.kind === 'favorite')
        db.prepare(
          input.saved
            ? 'INSERT OR IGNORE INTO favorites(slug) VALUES(?)'
            : 'DELETE FROM favorites WHERE slug=?',
        ).run(input.slug);
      else
        db.prepare(
          `INSERT INTO progress(slug,version,anchor) VALUES(?,?,?) ON CONFLICT(slug) DO UPDATE SET
        version=excluded.version,anchor=excluded.anchor,updated=unixepoch()`,
        ).run(input.slug, input.version, input.anchor);
    }, true);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
};
