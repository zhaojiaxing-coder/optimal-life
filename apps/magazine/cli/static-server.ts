import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import path from 'node:path';

export function serve(
  directory: () => string,
  port = Number(process.env.PREVIEW_PORT ?? 4322),
): Server {
  const host = '127.0.0.1';

  const MIME_TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.jpg': 'image/jpeg',
    '.avif': 'image/avif',
    '.gif': 'image/gif',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ttf': 'font/ttf',
  };

  function setSecurityHeaders(res: import('node:http').ServerResponse) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
  }

  function resolveFile(realDist: string, cleanPath: string): string | null {
    if (cleanPath.includes('\0')) return null;
    const candidate = path.resolve(realDist, `.${cleanPath}`);
    if (candidate !== realDist && !candidate.startsWith(realDist + path.sep)) return null;

    const tryRegularFile = (filePath: string): string | null => {
      if (!existsSync(filePath)) return null;
      let realFile: string;
      try {
        realFile = realpathSync(filePath);
      } catch {
        return null;
      }
      if (realFile !== realDist && !realFile.startsWith(realDist + path.sep)) return null;
      const stat = statSync(realFile);
      return stat.isFile() ? realFile : null;
    };

    const direct = tryRegularFile(candidate);
    if (direct) return direct;

    return tryRegularFile(path.join(candidate, 'index.html'));
  }

  const server = createServer((req, res) => {
    setSecurityHeaders(res);
    const method = req.method ?? 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    let cleanPath: string;
    try {
      const parsed = new URL(req.url ?? '/', 'http://127.0.0.1');
      cleanPath = decodeURIComponent(parsed.pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    let filePath: string | null = null;
    let status = 200;
    try {
      const realDist = realpathSync(directory());
      filePath = resolveFile(realDist, cleanPath);
      if (!filePath) {
        status = 404;
        filePath = resolveFile(realDist, '/404.html');
      }
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(method === 'HEAD' ? undefined : 'Not Found');
      return;
    }
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(method === 'HEAD' ? undefined : '404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const headers: Record<string, string> = {
      'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
    };
    if (ext === '.svg') {
      headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'";
    }
    res.writeHead(status, headers);
    if (method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(filePath)
      .on('error', () => res.destroy())
      .pipe(res);
  });

  server.listen(port, host, () => {
    console.log(`Static preview server listening at http://${host}:${port}`);
  });

  return server;
}
