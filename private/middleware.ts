import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(ctx.url.hostname))
    return new Response(null, { status: 403 });
  const origin = ctx.request.headers.get('origin');
  const port = process.env.PORT;
  if (
    ctx.request.method === 'POST' &&
    ![`http://127.0.0.1:${port}`, `http://localhost:${port}`].includes(origin ?? '')
  )
    return new Response(null, { status: 403 });
  const result = await next();
  if (!result.headers.has('Cache-Control')) {
    result.headers.set('Cache-Control', 'private, no-store');
  }
  result.headers.set('Referrer-Policy', 'no-referrer');
  result.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  result.headers.set('X-Content-Type-Options', 'nosniff');
  result.headers.set('X-Frame-Options', 'DENY');
  return result;
});
