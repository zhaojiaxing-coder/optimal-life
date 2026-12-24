import { existsSync, readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DateStringSchema,
  EvaluateRequestSchema,
  FavoriteRequestSchema,
  GenerateRequestSchema,
  SafeIdSchema,
  type Edition,
  type RadarItem,
} from '../domain/schemas.js';
import { formatLocalDate, redactSecrets } from '../domain/sanitize.js';
import { findEditionItem } from '../favorites/favorites.js';
import { buildEvaluationPrompt } from '../evaluation/prompt-builder.js';
import { EvaluationInProgressError, type CodexEvaluator } from '../evaluation/codex-evaluator.js';
import type { GenerationCoordinator } from '../editions/generate-edition.js';
import type { RadarStore } from '../storage/store.js';

export interface RadarServerDeps {
  store: RadarStore;
  coordinator: GenerationCoordinator;
  evaluator: CodexEvaluator;
  llmConfigured: boolean;
  webDir?: string;
}

const WEB_MODULES = new Set(['/app.js', '/card.js', '/evaluation.js', '/baseline.js', '/ui.js']);
const RECENT_EVALUATIONS = 20;
const MAX_JSON_BODY_BYTES = 64 * 1024;
const CODEX_CHECK_CACHE_TTL_MS = 30_000;
const LOOPBACK_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '[::1]']);
const PORT_RE = /^\d+$/;

function resolveDefaultWebDir(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const adjacent = join(here, '../web');
  if (existsSync(join(adjacent, 'index.html'))) {
    return adjacent;
  }
  const sourceFallback = join(here, '../../src/web');
  if (existsSync(join(sourceFallback, 'index.html'))) {
    return sourceFallback;
  }
  return adjacent;
}

function getErrorStatusCode(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'statusCode' in error && typeof error.statusCode === 'number') {
    return error.statusCode;
  }
  return undefined;
}

function createHttpError(message: string, statusCode: number): Error & { statusCode: number } {
  return Object.assign(new Error(message), { statusCode });
}

function setSecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  );
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  setSecurityHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function sendText(
  res: ServerResponse,
  statusCode: number,
  contentType: string,
  content: string,
): void {
  setSecurityHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', `${contentType}; charset=utf-8`);
  res.setHeader('Cache-Control', 'no-store');
  res.end(content);
}

export function isAllowedHostHeader(hostHeader: string | undefined, listeningPort: number): boolean {
  if (!hostHeader) return false;
  const trimmed = hostHeader.trim().toLowerCase();
  if (!trimmed) return false;

  let hostname = trimmed;
  let portPart: string | undefined;
  if (trimmed.startsWith('[')) {
    const endBracket = trimmed.indexOf(']');
    if (endBracket < 0) return false;
    hostname = trimmed.slice(0, endBracket + 1);
    const rest = trimmed.slice(endBracket + 1);
    if (rest) {
      if (!rest.startsWith(':')) return false;
      portPart = rest.slice(1);
    }
  } else {
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx >= 0) {
      hostname = trimmed.slice(0, colonIdx);
      portPart = trimmed.slice(colonIdx + 1);
    }
  }

  if (!LOOPBACK_HOSTNAMES.has(hostname)) {
    return false;
  }
  if (portPart !== undefined && !PORT_RE.test(portPart)) {
    return false;
  }
  if (listeningPort > 0) {
    const effectivePort = portPart ?? '80';
    if (effectivePort !== String(listeningPort)) {
      return false;
    }
  }
  return true;
}

function parseAllowedOrigin(
  originHeader: string | undefined,
  listeningPort: number,
): string | undefined {
  if (!originHeader) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(originHeader.trim());
  } catch {
    return undefined;
  }
  if (parsed.protocol !== 'http:') return undefined;
  if (parsed.username || parsed.password) return undefined;
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) return undefined;
  if (!LOOPBACK_HOSTNAMES.has(parsed.hostname.toLowerCase())) return undefined;
  if (listeningPort > 0 && (parsed.port || '80') !== String(listeningPort)) {
    return undefined;
  }
  return parsed.origin.toLowerCase();
}

export function isAllowedOriginHeader(
  originHeader: string | undefined,
  listeningPort: number,
): boolean {
  return parseAllowedOrigin(originHeader, listeningPort) !== undefined;
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const contentType = String(req.headers['content-type'] ?? '').toLowerCase();
  if (!contentType.includes('application/json')) {
    throw createHttpError('请求必须使用 application/json', 415);
  }

  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_JSON_BODY_BYTES) {
      throw createHttpError('请求体过大', 413);
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw createHttpError('请求 JSON 格式非法', 400);
  }
}

function collectPromptMap(
  edition: Edition | undefined,
  favorites: Array<{ item: RadarItem }>,
): Record<string, string> {
  const prompts: Record<string, string> = {};
  for (const item of edition?.items ?? []) {
    if (item.evaluationEligible) prompts[item.itemId] = buildEvaluationPrompt(item);
  }
  for (const fav of favorites) {
    if (fav.item.evaluationEligible && !(fav.item.itemId in prompts)) {
      prompts[fav.item.itemId] = buildEvaluationPrompt(fav.item);
    }
  }
  return prompts;
}

async function findItemForEvaluation(
  store: RadarStore,
  itemId: string,
  editionDate?: string,
): Promise<{ item: RadarItem; editionDate: string } | undefined> {
  const fromEdition = await findEditionItem(store, itemId, editionDate);
  if (fromEdition) return fromEdition;
  const favs = await store.favorites.list();
  const fav = favs.find((f) => f.itemId === itemId);
  if (fav) return { item: fav.item, editionDate: fav.editionDate };
  return undefined;
}

function createStaticAssetLoader(webDir: string): (pathname: string) => { contentType: string; content: string } | undefined {
  const baselinePath = fileURLToPath(new URL('../evaluation/baseline.js', import.meta.url));
  const assetSpecs = new Map<string, { filePath: string; contentType: string }>([
    ['/', { filePath: join(webDir, 'index.html'), contentType: 'text/html' }],
    ['/index.html', { filePath: join(webDir, 'index.html'), contentType: 'text/html' }],
    ['/styles.css', { filePath: join(webDir, 'styles.css'), contentType: 'text/css' }],
  ]);
  for (const modPath of WEB_MODULES) {
    assetSpecs.set(modPath, {
      filePath: modPath === '/baseline.js' ? baselinePath : join(webDir, modPath.slice(1)),
      contentType: 'application/javascript',
    });
  }

  // Preload assets at startup so concurrent `pnpm build` clearing `dist/web/` never causes 500s.
  const cache = new Map<string, { contentType: string; content: string }>();
  for (const [pathname, spec] of assetSpecs) {
    if (existsSync(spec.filePath)) {
      try {
        cache.set(pathname, {
          contentType: spec.contentType,
          content: readFileSync(spec.filePath, 'utf8'),
        });
      } catch {
        // Defer error until requested.
      }
    }
  }

  return (pathname: string) => {
    const cached = cache.get(pathname);
    if (cached) return cached;
    const spec = assetSpecs.get(pathname);
    if (!spec) return undefined;
    const loaded = {
      contentType: spec.contentType,
      content: readFileSync(spec.filePath, 'utf8'),
    };
    cache.set(pathname, loaded);
    return loaded;
  };
}

export function createRadarHttpServer(deps: RadarServerDeps): Server {
  const webDir = deps.webDir ?? resolveDefaultWebDir();
  const loadStaticAsset = createStaticAssetLoader(webDir);
  let codexCache: { value: boolean; expiresAt: number } | undefined;

  const isCodexAvailableCached = (): boolean => {
    const now = Date.now();
    if (codexCache && now < codexCache.expiresAt) {
      return codexCache.value;
    }
    const value = deps.evaluator.checkAvailable();
    codexCache = { value, expiresAt: now + CODEX_CHECK_CACHE_TTL_MS };
    return value;
  };

  const server = createServer(async (req, res) => {
    const addr = server.address();
    const listeningPort = typeof addr === 'object' && addr ? addr.port : 0;

    if (!isAllowedHostHeader(req.headers.host, listeningPort)) {
      sendJson(res, 403, { error: '禁止非本机回环 Host 访问' });
      return;
    }

    const method = (req.method ?? 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      const actualOrigin = parseAllowedOrigin(req.headers.origin, listeningPort);
      const expectedOrigin = new URL(`http://${req.headers.host!.trim()}`).origin.toLowerCase();
      if (!actualOrigin || actualOrigin !== expectedOrigin) {
        sendJson(res, 403, { error: '禁止跨源变更请求' });
        return;
      }
    }

    let url: URL;
    try {
      url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`);
    } catch {
      sendJson(res, 400, { error: '非法请求路径' });
      return;
    }

    const pathname = url.pathname;

    try {
      if (method === 'GET') {
        const asset = loadStaticAsset(pathname);
        if (asset) {
          sendText(res, 200, asset.contentType, asset.content);
          return;
        }
      }

      if (method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, { ok: true, service: 'ai-radar' });
        return;
      }

      if (method === 'GET' && pathname === '/api/state') {
        const requestedDate = url.searchParams.get('date');
        if (requestedDate !== null) {
          const valid = DateStringSchema.safeParse(requestedDate);
          if (!valid.success) {
            sendJson(res, 400, { error: 'date 参数必须为合法 YYYY-MM-DD' });
            return;
          }
        }

        const dates = await deps.store.listEditionDates();
        const selectedDate = requestedDate ?? dates[0];
        const edition = selectedDate ? await deps.store.getEdition(selectedDate) : undefined;
        if (requestedDate && !edition) {
          sendJson(res, 404, { error: `未找到 ${requestedDate} 期日报` });
          return;
        }

        const [favorites, latestRun, recentEvaluations] = await Promise.all([
          deps.store.favorites.list(),
          deps.store.getLatestRun(),
          deps.store.listEvaluations(),
        ]);

        const evaluationPrompts = collectPromptMap(edition, favorites);

        sendJson(res, 200, {
          today: formatLocalDate(),
          dates,
          selectedDate: edition?.date ?? null,
          edition: edition ?? null,
          latestRun: latestRun ?? null,
          activeRun: deps.coordinator.getActiveRun() ?? null,
          favorites,
          recentEvaluations: recentEvaluations.slice(0, RECENT_EVALUATIONS),
          evaluationPrompts,
          capabilities: {
            llmConfigured: deps.llmConfigured,
            codexAvailable: isCodexAvailableCached(),
          },
        });
        return;
      }

      if (method === 'GET' && pathname.startsWith('/api/editions/')) {
        const dateParam = pathname.slice('/api/editions/'.length);
        const parsed = DateStringSchema.safeParse(dateParam);
        if (!parsed.success) {
          sendJson(res, 400, { error: '无效日期格式' });
          return;
        }
        const edition = await deps.store.getEdition(parsed.data);
        if (!edition) {
          sendJson(res, 404, { error: `未找到 ${parsed.data} 期日报` });
          return;
        }
        sendJson(res, 200, { edition });
        return;
      }

      if (method === 'GET' && pathname === '/api/favorites') {
        const favorites = await deps.store.favorites.list();
        sendJson(res, 200, { favorites });
        return;
      }

      if (method === 'POST' && pathname === '/api/favorites') {
        const rawBody = await readJsonBody(req);
        const parsed = FavoriteRequestSchema.safeParse(rawBody);
        if (!parsed.success) {
          sendJson(res, 400, { error: '收藏参数不合法', details: parsed.error.issues });
          return;
        }
        try {
          const entry = await deps.store.favorites.add(parsed.data.itemId, parsed.data.editionDate);
          sendJson(res, 200, { favorite: entry });
        } catch (err) {
          sendJson(res, 404, { error: err instanceof Error ? err.message : '未找到条目' });
        }
        return;
      }

      if (method === 'DELETE' && pathname.startsWith('/api/favorites/')) {
        let itemIdParam: string;
        try {
          itemIdParam = decodeURIComponent(pathname.slice('/api/favorites/'.length));
        } catch {
          sendJson(res, 400, { error: '无效 itemId' });
          return;
        }
        const parsed = SafeIdSchema.safeParse(itemIdParam);
        if (!parsed.success) {
          sendJson(res, 400, { error: '无效 itemId' });
          return;
        }
        const removed = await deps.store.favorites.remove(parsed.data);
        if (!removed) {
          sendJson(res, 404, { error: '收藏条目不存在' });
          return;
        }
        sendJson(res, 200, { removed: true, itemId: parsed.data });
        return;
      }

      if (method === 'POST' && pathname === '/api/generate') {
        const rawBody = await readJsonBody(req);
        const parsed = GenerateRequestSchema.safeParse(rawBody);
        if (!parsed.success) {
          sendJson(res, 400, { error: '生成参数不合法', details: parsed.error.issues });
          return;
        }
        const result = await deps.coordinator.triggerRun({
          date: parsed.data.date,
          trigger: 'manual',
          mode: parsed.data.mode,
        });
        if (!result.accepted) {
          sendJson(res, 409, {
            error: result.reason,
            activeRun: result.run,
          });
          return;
        }
        sendJson(res, 200, {
          run: result.run,
          edition: result.edition ?? null,
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/evaluate') {
        const rawBody = await readJsonBody(req);
        const parsed = EvaluateRequestSchema.safeParse(rawBody);
        if (!parsed.success) {
          sendJson(res, 400, { error: '评估参数不合法', details: parsed.error.issues });
          return;
        }
        const target = await findItemForEvaluation(
          deps.store,
          parsed.data.itemId,
          parsed.data.editionDate,
        );
        if (!target) {
          sendJson(res, 404, { error: `未找到待评估条目 ${parsed.data.itemId}` });
          return;
        }
        if (!target.item.evaluationEligible) {
          sendJson(res, 400, { error: '该条目没有可评估的实践方法' });
          return;
        }
        const record = await deps.evaluator.evaluateItem(target.item, target.editionDate, parsed.data.baseline);
        await deps.store.saveEvaluation(record);
        sendJson(res, 200, { evaluation: record });
        return;
      }

      sendJson(res, 404, { error: '接口不存在' });
    } catch (error) {
      const status =
        error instanceof EvaluationInProgressError
          ? 409
          : getErrorStatusCode(error) ?? 500;
      if (status >= 500) {
        console.error(
          '[ai-radar] 请求处理失败:',
          redactSecrets(error instanceof Error ? error.stack || error.message : String(error)),
        );
        sendJson(res, status, { error: '服务器内部错误' });
        return;
      }
      const message = redactSecrets(error instanceof Error ? error.message : String(error));
      sendJson(res, status, { error: message });
    }
  });

  return server;
}
