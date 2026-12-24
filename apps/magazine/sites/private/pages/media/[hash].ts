import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { read } from '@private/db';
import { digest, home, objectFile } from '@server/storage/database';

export const GET: APIRoute = ({ params, request }) => {
  const hash = params.hash ?? '';
  if (!/^[0-9a-f]{64}$/.test(hash)) return new Response(null, { status: 404 });
  const asset = read((db) =>
    db.prepare('SELECT mime FROM objects JOIN refs USING(hash) WHERE hash=? LIMIT 1').get(hash),
  );
  if (!asset) return new Response(null, { status: 404 });
  const etag = `"${hash}"`;
  const cacheControl = 'private, max-age=31536000, immutable';
  const ifNoneMatch = request.headers.get('if-none-match');
  if (
    ifNoneMatch &&
    ifNoneMatch.split(',').some((tag) => {
      const trimmed = tag.trim();
      return trimmed === '*' || trimmed === etag || trimmed === `W/${etag}`;
    })
  ) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        'Cache-Control': cacheControl,
      },
    });
  }
  try {
    const bytes = readFileSync(objectFile(home(), hash));
    if (digest(bytes) === hash)
      return new Response(bytes, {
        headers: {
          'Content-Type': String(asset.mime),
          ETag: etag,
          'Cache-Control': cacheControl,
        },
      });
  } catch (error) {
    /* Missing local media must not affect article rendering. */
    console.warn('本地媒体读取失败', hash, error);
  }
  return new Response(null, { status: 503 });
};
