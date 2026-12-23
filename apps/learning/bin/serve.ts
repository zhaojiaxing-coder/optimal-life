import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(appRoot, 'dist');
const ALLOWED_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);
const host = process.env.LEARNING_HOST ?? '127.0.0.1';
const rawPort = process.env.LEARNING_PORT ?? process.env.PORT ?? '4326';
const port = Number(rawPort);

if (!ALLOWED_HOSTS.has(host)) {
  console.error(`Invalid LEARNING_HOST: ${host}. Only loopback hosts are allowed.`);
  process.exit(2);
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Invalid LEARNING_PORT: ${rawPort}`);
  process.exit(2);
}

if (!existsSync(path.join(distDir, 'index.html'))) {
  console.error(
    `Missing build output at ${distDir}. Run "pnpm run build:learning" first.`,
  );
  process.exit(1);
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
};

function resolveFile(urlPathname: string): string | null {
  const cleanPath = decodeURIComponent(urlPathname.split('?')[0] ?? '/');
  const candidate = path.resolve(distDir, `.${cleanPath}`);
  if (candidate !== distDir && !candidate.startsWith(distDir + path.sep)) {
    return null;
  }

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
  const method = req.method ?? 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, {
      Allow: 'GET, HEAD',
      'Content-Type': 'text/plain; charset=utf-8',
    });
    res.end('405 Method Not Allowed');
    return;
  }

  let filePath: string | null = null;
  let status = 200;

  try {
    filePath = resolveFile(req.url ?? '/');
    if (!filePath) {
      status = 404;
      filePath = resolveFile('/404.html');
    }
  } catch {
    res.writeHead(404);
    res.end(method === 'HEAD' ? undefined : 'Not Found');
    return;
  }

  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(method === 'HEAD' ? undefined : '404 Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(status, {
    'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(filePath)
    .on('error', () => res.destroy())
    .pipe(res);
});

process.once('SIGINT', () => server.close(() => process.exit(130)));
process.once('SIGTERM', () => server.close(() => process.exit(143)));

server.listen(port, host, () => {
  const displayHost = host.includes(':') ? `[${host}]` : host;
  console.log(`Learning app listening at http://${displayHost}:${port}/`);
});
