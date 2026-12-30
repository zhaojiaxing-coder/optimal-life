import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultDistDir = path.join(appRoot, 'dist');
const ALLOWED_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);
const GZIP_MIN_BYTES = 1024;
const COMPRESSIBLE_EXTS = new Set([
  '.html',
  '.css',
  '.js',
  '.mjs',
  '.svg',
  '.json',
  '.txt',
  '.map',
]);

// 'unsafe-inline' is required by the theme prepaint inline script and dynamic inline styles.
export const DEFAULT_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "frame-src https://player.bilibili.com 'self'",
].join('; ');

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': DEFAULT_CSP,
};

export const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
};

export type ResolveFileResult =
  | { kind: 'file'; filePath: string; size: number; pathname: string }
  | { kind: 'not_found' }
  | { kind: 'bad_request' };

export function isAllowedHost(
  hostHeader: string | undefined,
  expectedPort: number,
): boolean {
  if (!hostHeader) return false;
  const trimmed = hostHeader.trim().toLowerCase();
  if (!trimmed) return false;

  let hostname: string;
  let portPart: string | undefined;
  if (trimmed.startsWith('[')) {
    const match = /^\[([^\]]+)\](?::(\d+))?$/.exec(trimmed);
    if (!match) return false;
    hostname = match[1] ?? '';
    portPart = match[2];
  } else {
    const match = /^([^:]+)(?::(\d+))?$/.exec(trimmed);
    if (!match) return false;
    hostname = match[1] ?? '';
    portPart = match[2];
  }

  if (!ALLOWED_HOSTS.has(hostname)) return false;
  if (portPart === undefined) return expectedPort === 80;
  return portPart === String(expectedPort);
}

export function acceptsGzip(acceptEncoding: string | string[] | undefined): boolean {
  const raw = Array.isArray(acceptEncoding) ? acceptEncoding.join(',') : acceptEncoding;
  if (!raw) return false;
  for (const part of raw.split(',')) {
    const [encodingRaw, ...params] = part.trim().toLowerCase().split(';');
    const encoding = encodingRaw?.trim();
    if (encoding !== 'gzip' && encoding !== '*') continue;
    let q = 1;
    for (const param of params) {
      const [key, value] = param.trim().split('=');
      if (key?.trim() === 'q') {
        const parsed = Number(value?.trim());
        q = Number.isFinite(parsed) ? parsed : 0;
      }
    }
    if (encoding === 'gzip') return q > 0;
    if (q > 0) return true;
  }
  return false;
}

function isInsideRoot(target: string, realRoot: string): boolean {
  return target === realRoot || target.startsWith(realRoot + path.sep);
}

function resolveRealFile(candidate: string, realRoot: string): { filePath: string; size: number } | null {
  if (!isInsideRoot(candidate, realRoot) || !existsSync(candidate)) {
    return null;
  }
  let realCandidate: string;
  try {
    realCandidate = realpathSync(candidate);
  } catch {
    return null;
  }
  if (!isInsideRoot(realCandidate, realRoot)) {
    return null;
  }
  const stat = statSync(realCandidate);
  if (stat.isFile()) {
    return { filePath: realCandidate, size: stat.size };
  }
  return null;
}

function tryRealpath(dirPath: string): string | null {
  try {
    return realpathSync(dirPath);
  } catch {
    return null;
  }
}

export function resolveFile(
  rawUrl: string,
  distDir: string = defaultDistDir,
  cachedRealRoot?: string | null,
): ResolveFileResult {
  if (rawUrl.includes('\0') || rawUrl.startsWith('//')) {
    return { kind: 'bad_request' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl, 'http://127.0.0.1');
  } catch {
    return { kind: 'bad_request' };
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(parsed.pathname);
  } catch {
    return { kind: 'bad_request' };
  }

  if (decoded.includes('\0') || !decoded.startsWith('/')) {
    return { kind: 'bad_request' };
  }

  const realRoot = cachedRealRoot === undefined ? tryRealpath(distDir) : cachedRealRoot;
  if (realRoot === null) {
    return { kind: 'not_found' };
  }

  const candidate = path.resolve(realRoot, `.${decoded}`);
  if (!isInsideRoot(candidate, realRoot) || !existsSync(candidate)) {
    return { kind: 'not_found' };
  }

  let realCandidate: string;
  try {
    realCandidate = realpathSync(candidate);
  } catch {
    return { kind: 'not_found' };
  }
  if (!isInsideRoot(realCandidate, realRoot)) {
    return { kind: 'not_found' };
  }

  const stat = statSync(realCandidate);
  if (stat.isFile()) {
    return { kind: 'file', filePath: realCandidate, size: stat.size, pathname: decoded };
  }
  if (stat.isDirectory()) {
    const idx = resolveRealFile(path.join(realCandidate, 'index.html'), realRoot);
    if (idx) {
      return { kind: 'file', filePath: idx.filePath, size: idx.size, pathname: decoded };
    }
  }

  return { kind: 'not_found' };
}

export function createLearningServer(options?: { distDir?: string; port?: number }): Server {
  const distDir = options?.distDir ?? defaultDistDir;
  const fallbackPort = options?.port ?? 4326;
  let cachedRealRoot: string | null = tryRealpath(distDir);

  function getRealRoot(): string | null {
    if (cachedRealRoot !== null) return cachedRealRoot;
    cachedRealRoot = tryRealpath(distDir);
    return cachedRealRoot;
  }

  const server = createServer((req, res) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      res.setHeader(name, value);
    }
    res.setHeader('Cache-Control', 'no-store');

    const address = server.address();
    const expectedPort = address && typeof address === 'object' ? address.port : fallbackPort;
    if (!isAllowedHost(req.headers.host, expectedPort)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(req.method === 'HEAD' ? undefined : '403 Forbidden');
      return;
    }

    const method = req.method ?? 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, {
        Allow: 'GET, HEAD',
        'Content-Type': 'text/plain; charset=utf-8',
      });
      res.end('405 Method Not Allowed');
      return;
    }

    const realRoot = getRealRoot();
    let resolved = resolveFile(req.url ?? '/', distDir, realRoot);
    let status = 200;

    if (resolved.kind === 'bad_request') {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(method === 'HEAD' ? undefined : '400 Bad Request');
      return;
    }

    if (resolved.kind === 'not_found') {
      status = 404;
      resolved = resolveFile('/404.html', distDir, realRoot);
    }

    if (resolved.kind !== 'file') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(method === 'HEAD' ? undefined : '404 Not Found');
      return;
    }

    const ext = path.extname(resolved.filePath).toLowerCase();
    const isImmutableAsset = status === 200 && resolved.pathname.startsWith('/_astro/');
    const canCompress = COMPRESSIBLE_EXTS.has(ext) && resolved.size >= GZIP_MIN_BYTES;
    const useGzip = canCompress && acceptsGzip(req.headers['accept-encoding']);

    const headers: Record<string, string> = {
      'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
      'Cache-Control': isImmutableAsset
        ? 'public, max-age=31536000, immutable'
        : 'no-store',
    };
    if (canCompress) {
      headers.Vary = 'Accept-Encoding';
    }
    if (useGzip) {
      headers['Content-Encoding'] = 'gzip';
    } else {
      headers['Content-Length'] = String(resolved.size);
    }

    res.writeHead(status, headers);
    if (method === 'HEAD') {
      res.end();
      return;
    }

    const stream = createReadStream(resolved.filePath);
    if (useGzip) {
      const gzip = createGzip();
      stream.on('error', () => res.destroy());
      gzip.on('error', () => res.destroy());
      stream.pipe(gzip).pipe(res);
      return;
    }
    stream.on('error', () => res.destroy()).pipe(res);
  });

  return server;
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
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

  if (!existsSync(path.join(defaultDistDir, 'index.html'))) {
    console.error(
      `Missing build output at ${defaultDistDir}. Run "pnpm run build:learning" first.`,
    );
    process.exit(1);
  }

  const server = createLearningServer({ distDir: defaultDistDir, port });

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `端口 ${port} 已被占用，请先关闭占用进程或通过 LEARNING_PORT 指定其他端口。`,
      );
    } else {
      console.error(`学习应用服务启动失败：${error.message}`);
    }
    process.exit(1);
  });

  const shutdown = (exitCode: number) => {
    server.closeIdleConnections?.();
    server.close(() => process.exit(exitCode));
  };
  process.once('SIGINT', () => shutdown(130));
  process.once('SIGTERM', () => shutdown(143));

  server.listen(port, host, () => {
    const displayHost = host.includes(':') ? `[${host}]` : host;
    console.log(`Learning app listening at http://${displayHost}:${port}/`);
  });
}
