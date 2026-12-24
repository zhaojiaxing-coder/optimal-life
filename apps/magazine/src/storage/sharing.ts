import { load } from 'cheerio';
import { digest, transaction, type DB, checkMedia, outside } from '@server/storage/database';
import { join } from 'node:path';
import { readFileSync, rmSync } from 'node:fs';
import { ShareDecisionSchema, type ShareDecision } from '@/lib/api-contracts';
import { workFrontmatterSchema } from '@/lib/schemas';
import type { StoredWork } from '@server/library/work-queries';

export class ShareConflictError extends Error {}

const MIME_TO_EXT: Readonly<Record<string, string>> = Object.freeze({
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
});

function imageExt(mime: unknown): string {
  const ext = typeof mime === 'string' ? MIME_TO_EXT[mime] : undefined;
  if (!ext) throw new ShareConflictError('不支持的图片类型');
  return ext;
}

const LICENSE_NEGATION_RE =
  /(?:未经|未获|无|不|禁止|严禁|未取得).{0,4}许可|许可(?:未知|不明|待核|未确认|已过期)/;

function details(db: DB, slug: string, version: string) {
  const row = db.prepare('SELECT * FROM versions WHERE slug=? AND version=?').get(slug, version);
  if (!row) throw new ShareConflictError('未找到作品版本');
  const media = db
    .prepare(
      'SELECT DISTINCT hash,mime FROM refs JOIN objects USING(hash) WHERE id=? ORDER BY hash',
    )
    .all(row.id!);
  const assets = media.map((m) => String(m.hash));
  const fingerprint = digest(
    JSON.stringify([row.fingerprint, row.data, row.html, row.headings, media]),
  );
  const entry: StoredWork = {
    data: workFrontmatterSchema.parse(JSON.parse(String(row.data))),
    html: String(row.html),
    headings: JSON.parse(String(row.headings)),
  };
  if (entry.data.slug !== slug || entry.data.version !== version || entry.data.status !== 'ready')
    throw new ShareConflictError('需要完整的可读版本');
  return { entry, id: Number(row.id), assets, media, fingerprint };
}

function describeItem(db: DB, slug: string, item: ReturnType<typeof details>) {
  const records = db
    .prepare(
      `SELECT p.id,p.version_id,p.status,v.version FROM publications p JOIN versions v ON v.id=p.version_id
    WHERE p.slug=? ORDER BY p.id DESC`,
    )
    .all(slug);
  const status = String(records.find((r) => r.version_id === item.id)?.status ?? 'private');
  const live = records.find((r) => r.status === 'published');
  const next = records.find((r) => r.status === 'pending' || r.status === 'approved');
  return {
    status,
    assets: item.assets,
    token: digest(JSON.stringify([item.fingerprint, records])),
    live: live ? String(live.version) : undefined,
    next: next ? String(next.version) : undefined,
  };
}

export function describe(db: DB, slug: string, version: string) {
  return describeItem(db, slug, details(db, slug, version));
}

// Explicitly project the fields needed by the static page. Never export the private index,
// editorial notes, unrelated versions, recommendation graph or raw Markdown.
function project(item: ReturnType<typeof details>) {
  const { data: d, html, headings } = item.entry;
  const paths = new Map(
    item.media.map((m) => ['/media/' + m.hash, '/media/' + m.hash + '.' + imageExt(m.mime)]),
  );
  const used = new Set<string>();
  const image = (src: string) => {
    const path = paths.get(src);
    if (!path) throw new ShareConflictError('图片引用与核准清单不符');
    used.add(src);
    return path;
  };
  const $ = load(html, null, false);
  $('img').each((_, el) => {
    const img = $(el);
    const figure = img.closest('figure');
    const captionText = figure.find('figcaption').text();
    if (
      !img.attr('alt')?.trim() ||
      !captionText.includes('许可') ||
      LICENSE_NEGATION_RE.test(captionText) ||
      !figure.find('figcaption a[href^="https://"]').length
    )
      throw new ShareConflictError('正文图片缺少说明、许可或来源页');
    img.attr('src', image(img.attr('src') ?? ''));
  });
  $('a[href]').each((_, el) => {
    const a = $(el),
      href = a.attr('href')!;
    if (paths.has(href)) a.attr('href', image(href));
    else if (!/^(?:https?:\/\/|#)/i.test(href))
      throw new ShareConflictError('正文含未获准的内部引用，请修订后重新确认');
  });
  const plate = <T extends { src: string; license: string; credit: string }>(p: T) => {
    if (
      !p.credit.trim() ||
      !p.license.trim() ||
      /unknown|未授权|仅限私人|待核|未知/i.test(p.license)
    )
      throw new ShareConflictError('图片缺少有效署名或许可');
    return { ...p, src: image(p.src) };
  };
  if (!d.revisionLog.some((r) => r.version === d.version))
    throw new ShareConflictError('缺少本版本的修订说明');
  const data = workFrontmatterSchema.parse({
    slug: d.slug,
    version: d.version,
    title: d.title,
    subtitle: d.subtitle,
    deck: d.deck,
    kind: d.kind,
    processingMode: d.processingMode,
    status: 'ready',
    topic: d.topic,
    publishedAt: d.publishedAt,
    readingMinutes: d.readingMinutes,
    authors: d.authors.map(({ name }) => ({ name })),
    editors: d.editors.map(({ name }) => ({ name })),
    translators: d.translators.map(({ name }) => ({ name })),
    cover: d.cover && plate(d.cover),
    photos: d.photos.map(plate),
    externalPrimaryUrl: d.externalPrimaryUrl,
    externalReadLabel: d.externalReadLabel,
    externalAccessSummary: d.externalAccessSummary,
    sources: d.sources.map(({ fallbackNote, ...source }) => source),
    revisionLog: d.revisionLog.filter((r) => r.version === d.version),
    showTomatoChart: d.showTomatoChart,
  });
  if (used.size !== paths.size) throw new ShareConflictError('存在无对应正文的图片引用');
  return { data, html: $.html(), headings };
}

// Delete only generated content from the previously active release, after commit.
// A unique directory name and marker keep unrelated folders out of cleanup.
function removePrevious(root: string, previous: unknown) {
  if (typeof previous !== 'string' || !/^release-[a-zA-Z0-9]+$/.test(previous)) return;
  try {
    const path = join(outside(root), 'shared', previous);
    if (outside(path) !== path || readFileSync(join(path, '.generated'), 'utf8') !== previous)
      return;
    rmSync(path, { recursive: true, force: true });
  } catch (error) {
    console.warn('旧精选缓存清理未完成', previous, error);
  }
}

export function change(db: DB, root: string, input: ShareDecision) {
  const { slug, version, action, assets, token, confirmed } = ShareDecisionSchema.parse(input);
  const previous = transaction(db, () => {
    const item = details(db, slug, version);
    const state = describeItem(db, slug, item);
    if (state.token !== token) throw new ShareConflictError('共享状态已变化，请刷新页面后重试');
    if (action === 'queue') {
      if (state.next || state.status === 'published')
        throw new ShareConflictError('请先处理已选版本');
      db.prepare(
        "INSERT INTO publications(slug,version_id,visibility,status,fingerprint,assets) VALUES(?,?,'private','pending',?,?)",
      ).run(slug, item.id, item.fingerprint, JSON.stringify(item.assets));
    } else if (action === 'approve') {
      if (state.status !== 'pending' || !confirmed)
        throw new ShareConflictError('仅可由本人核准待确认版本');
      if (JSON.stringify([...assets].sort()) !== JSON.stringify(item.assets))
        throw new ShareConflictError('需要逐张确认图片许可');
      checkMedia(db, root, item.id);
      project(item);
      const updated = db
        .prepare(
          `UPDATE publications SET status='approved',visibility='public',approved_at=unixepoch()
        WHERE version_id=? AND status='pending' AND fingerprint=?`,
        )
        .run(item.id, item.fingerprint);
      if (!updated.changes) throw new ShareConflictError('内容已变化，请撤回并重新确认');
    } else {
      if (!confirmed) throw new ShareConflictError('请确认撤回');
      const updated = db
        .prepare(
          `UPDATE publications SET status='withdrawn',visibility='private',withdrawn_at=unixepoch()
        WHERE version_id=? AND status!='withdrawn'`,
        )
        .run(item.id);
      if (!updated.changes) throw new ShareConflictError('没有可撤回的记录');
      if (state.status === 'published')
        return db.prepare('DELETE FROM shared_build RETURNING release').get()?.release;
    }
  });
  removePrevious(root, previous);
  return describe(db, slug, version);
}

export function selection(db: DB, root: string) {
  const rows = db
    .prepare(
      `SELECT p.*,v.version FROM publications p JOIN versions v ON v.id=p.version_id
    WHERE visibility='public' AND approved_at IS NOT NULL AND
    (status='approved' OR (status='published' AND NOT EXISTS
      (SELECT 1 FROM publications n WHERE n.slug=p.slug AND n.status='approved')))
    ORDER BY p.id DESC`,
    )
    .all();
  const files = new Map<string, string>();
  const entries = rows.map((row) => {
    const item = details(db, String(row.slug), String(row.version));
    if (item.fingerprint !== row.fingerprint || JSON.stringify(item.assets) !== row.assets)
      throw new ShareConflictError('核准版本摘要不符');
    checkMedia(db, root, item.id);
    for (const m of item.media) files.set(String(m.hash), imageExt(m.mime));
    return project(item);
  });
  return { entries, files, key: digest(JSON.stringify(rows)) };
}

export function activate(db: DB, root: string, key: string, release: string) {
  const previous = transaction(db, () => {
    if (selection(db, root).key !== key)
      throw new ShareConflictError('生成期间共享清单已变化，请重新生成');
    db.exec(`UPDATE publications SET visibility='private',status='withdrawn',withdrawn_at=unixepoch()
      WHERE status='published' AND slug IN (SELECT slug FROM publications WHERE status='approved');
      UPDATE publications SET status='published',published_at=unixepoch() WHERE status='approved';`);
    const old = db.prepare('SELECT release FROM shared_build').get()?.release;
    db.prepare('INSERT OR REPLACE INTO shared_build VALUES(1,?)').run(release);
    return old;
  });
  if (previous !== release) removePrevious(root, previous);
}
