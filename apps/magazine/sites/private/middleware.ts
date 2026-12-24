import { defineMiddleware } from 'astro:middleware';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);
const PRIVATE_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'";

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (!LOOPBACK_HOSTS.has(ctx.url.hostname))
    return new Response(null, { status: 403 });
  const origin = ctx.request.headers.get('origin');
  const port = process.env.PORT?.trim();
  if (
    ctx.request.method === 'POST' &&
    (!port ||
      ![
        `http://127.0.0.1:${port}`,
        `http://localhost:${port}`,
        `http://[::1]:${port}`,
      ].includes(origin ?? ''))
  )
    return new Response(null, { status: 403 });
  const result = await next();
  if (!result.headers.has('Cache-Control')) {
    result.headers.set('Cache-Control', 'private, no-store');
  }
  if (!result.headers.has('Content-Security-Policy')) {
    result.headers.set('Content-Security-Policy', PRIVATE_CSP);
  }
  result.headers.set('Referrer-Policy', 'no-referrer');
  result.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  result.headers.set('X-Content-Type-Options', 'nosniff');
  result.headers.set('X-Frame-Options', 'DENY');
  return result;
});
