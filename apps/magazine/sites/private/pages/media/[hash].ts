import type { APIRoute } from 'astro';
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { read } from '@private/db';
import { fileDigestSync, home, objectFile } from '@server/storage/database';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/heif',
]);

export const GET: APIRoute = ({ params, request }) => {
  const hash = params.hash ?? '';
  if (!/^[0-9a-f]{64}$/.test(hash)) return new Response(null, { status: 404 });
  const asset = read((db) =>
    db
      .prepare('SELECT objects.mime, objects.bytes FROM objects JOIN refs USING(hash) WHERE hash=? LIMIT 1')
      .get(hash),
  );
  if (!asset) return new Response(null, { status: 404 });
  const mime = String(asset.mime);
  if (!ALLOWED_IMAGE_MIMES.has(mime)) return new Response(null, { status: 503 });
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
    const file = objectFile(home(), hash);
    const actual = fileDigestSync(file);
    if (actual.hash === hash && actual.bytes === Number(asset.bytes)) {
      const nodeStream = createReadStream(file);
      nodeStream.on('error', (err) => {
        console.warn('本地媒体流读取失败', hash, err);
      });
      const body = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
      return new Response(body, {
        headers: {
          'Content-Type': mime,
          'Content-Length': String(actual.bytes),
          ETag: etag,
          'Cache-Control': cacheControl,
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
  } catch (error) {
    /* Missing local media must not affect article rendering. */
    console.warn('本地媒体读取失败', hash, error);
  }
  return new Response(null, { status: 503 });
};
