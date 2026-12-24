import type { APIRoute } from 'astro';
import { RecordUpdateSchema } from '@/lib/api-contracts';
import { read, study } from '../db';
import { readJsonBody } from '../request';
import { readableWork } from '@server/library/work-queries';

function hasHtmlAnchor(html: string, anchor: string): boolean {
  const escaped = anchor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[\\s<])id="${escaped}"`).test(html);
}

export const POST: APIRoute = async ({ request }) => {
  const body = await readJsonBody(request);
  if (!body.ok) return new Response(null, { status: body.status });
  const parsed = RecordUpdateSchema.safeParse(body.data);
  if (!parsed.success) return new Response(null, { status: 400 });
  const input = parsed.data;
  try {
    const item = read((db) => readableWork(db, input.slug, input.version));
    if (!item) return new Response(null, { status: 404 });
    if (
      input.kind === 'progress' &&
      !(
        item.headings.some((h) => h.slug === input.anchor) ||
        item.data.photos.some((p) => p.id === input.anchor) ||
        hasHtmlAnchor(item.html, input.anchor)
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
  } catch (error) {
    console.warn('阅读记录保存失败', error);
    return new Response(null, { status: 503 });
  }
};
