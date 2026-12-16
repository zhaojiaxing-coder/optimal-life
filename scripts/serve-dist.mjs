import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const host = '127.0.0.1';
const port = Number(process.env.PREVIEW_PORT ?? 4322);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function resolveFile(urlPathname) {
  const cleanPath = decodeURIComponent(urlPathname.split('?')[0] ?? '/');
  const candidate = path.resolve(distDir, `.${cleanPath}`);
  if (!candidate.startsWith(distDir)) return null;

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
  const filePath = resolveFile(req.url ?? '/');
  if (!filePath) {
    const notFound = path.join(distDir, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    if (existsSync(notFound)) {
      createReadStream(notFound).pipe(res);
    } else {
      res.end('404 Not Found');
    }
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
  });
  createReadStream(filePath).pipe(res);
});

server.listen(port, host, () => {
  console.log(`Static preview server listening at http://${host}:${port}`);
});
