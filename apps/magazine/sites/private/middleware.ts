import { defineMiddleware } from 'astro:middleware';
import { parseConfiguredPort } from '@server/storage/database';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const PRIVATE_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-src https://www.youtube-nocookie.com; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'";

function isLoopbackHostHeader(hostHeader: string, configuredPort?: string): boolean {
  const normalized = hostHeader.trim().toLowerCase();
  if (configuredPort) {
    return (
      normalized === `127.0.0.1:${configuredPort}` ||
      normalized === `localhost:${configuredPort}` ||
      normalized === `[::1]:${configuredPort}`
    );
  }
  try {
    return LOOPBACK_HOSTS.has(new URL(`http://${normalized}`).hostname);
  } catch {
    return false;
  }
}

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (!LOOPBACK_HOSTS.has(ctx.url.hostname)) {
    return new Response(null, { status: 403 });
  }
  const port = parseConfiguredPort(process.env.PORT);
  const hostHeader = ctx.request.headers.get('host');
  if (
    (ctx.request.method === 'GET' || ctx.request.method === 'HEAD') &&
    hostHeader &&
    !isLoopbackHostHeader(hostHeader, port)
  ) {
    return new Response(null, { status: 403 });
  }
  const origin = ctx.request.headers.get('origin');
  if (
    MUTATING_METHODS.has(ctx.request.method) &&
    (!port ||
      ![
        `http://127.0.0.1:${port}`,
        `http://localhost:${port}`,
        `http://[::1]:${port}`,
      ].includes(origin ?? ''))
  ) {
    return new Response(null, { status: 403 });
  }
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
