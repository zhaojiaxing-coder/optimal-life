import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

/** @param {()=>string} directory */
export function serve(directory, port = Number(process.env.PREVIEW_PORT ?? 4322)) {
  const host = '127.0.0.1';

  const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.jpg': 'image/jpeg',
    '.avif': 'image/avif',
    '.gif': 'image/gif',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
  };

  function resolveFile(distDir, urlPathname) {
    const cleanPath = decodeURIComponent(urlPathname.split('?')[0] ?? '/');
    const candidate = path.resolve(distDir, `.${cleanPath}`);
    if (candidate !== distDir && !candidate.startsWith(distDir + path.sep)) return null;

    if (existsSync(candidate)) {
      const stat = statSync(candidate);
      if (stat.isFile()) return candidate;
      if (stat.isDirectory()) {
        const idx = path.join(candidate, 'index.html');
        if (existsSync(idx)) return idx;
      }
    }

    const withIndex = path.join(candidate, 'index.html');
    if (existsSync(withIndex)) return withIndex;

    return null;
  }

  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    let filePath;
    let status = 200;
    try {
      const distDir = directory();
      filePath = resolveFile(distDir, req.url ?? '/');
      if (!filePath) {
        status = 404;
        filePath = resolveFile(distDir, '/404.html');
      }
    } catch {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    if (!filePath) {
      res.writeHead(404);
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(status, {
      'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
    });
    createReadStream(filePath)
      .on('error', () => res.destroy())
      .pipe(res);
  });

  server.listen(port, host, () => {
    console.log(`Static preview server listening at http://${host}:${port}`);
  });

  return server;
}
