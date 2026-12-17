import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { read } from '../../library';
import { digest, home, objectFile } from '../../../src/storage/database';

export const GET: APIRoute = ({ params }) => {
  const hash = params.hash ?? '';
  if (!/^[0-9a-f]{64}$/.test(hash)) return new Response(null, { status: 404 });
  const asset = read((db) =>
    db.prepare('SELECT mime FROM objects JOIN refs USING(hash) WHERE hash=? LIMIT 1').get(hash),
  );
  if (!asset) return new Response(null, { status: 404 });
  try {
    const bytes = readFileSync(objectFile(home(), hash));
    if (digest(bytes) === hash)
      return new Response(bytes, { headers: { 'Content-Type': String(asset.mime) } });
  } catch {
    /* Missing local media must not affect article rendering. */
  }
  return new Response(null, { status: 503 });
};
