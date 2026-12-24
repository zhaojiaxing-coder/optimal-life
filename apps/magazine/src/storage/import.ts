import {
  closeSync,
  existsSync,
  fsyncSync,
  linkSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { load } from 'cheerio';
import { marked } from 'marked';
import sanitize from 'sanitize-html';
import sharp from 'sharp';
import { parse } from 'yaml';
import {
  issueDataSchema,
  workFrontmatterSchema,
  type WorkFrontmatter,
  type IssueData,
} from '@/lib/schemas';
import { type DB, digest, objectFile, transaction, checkMedia } from '@server/storage/database';
import { tokens } from '@server/search/search';
import { type StoredWork } from '@server/library/work-queries';

export function install(file: string, bytes: Buffer, hash: string) {
  mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  if (!existsSync(file)) {
    const temp = file + '.' + randomUUID();
    const fd = openSync(temp, 'wx', 0o600);
    try {
      writeFileSync(fd, bytes);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    try {
      linkSync(temp, file);
    } catch (error) {
      if (!existsSync(file)) throw error;
    } finally {
      unlinkSync(temp);
    }
  }
  if (digest(readFileSync(file)) !== hash) throw new Error('对象损坏 ' + hash);
}

function within(folder: string, file: string) {
  const actual = realpathSync(path.join(folder, file));
  if (!actual.startsWith(realpathSync(folder) + path.sep))
    throw new Error('文件超出导入目录 ' + file);
  return actual;
}
export function mediaPath(src: string) {
  if (
    !/^\/images\/(?:[\p{L}\d_.-]+\/)*[\p{L}\d_.-]+\.(?:jpg|jpeg|png|webp|gif|avif)$/iu.test(src) ||
    src.split('/').some((p) => p === '..' || p === '.')
  )
    throw new Error('图片路径无效 ' + src);
  return src.slice(1);
}
interface Asset {
  hash: string;
  bytes: number;
  mime: string;
  width: number;
  height: number;
}
export function renderSanitizedHtml(body: string) {
  return sanitize(marked.parse(body, { async: false }), {
    allowedTags: [...sanitize.defaults.allowedTags, 'img', 'details', 'summary'],
    allowedAttributes: {
      details: ['class', 'data-sidenote-id'],
      span: ['class'],
      div: ['class', 'role', 'aria-label', 'tabindex'],
      figure: ['class'],
      p: ['class'],
      table: ['class'],
      a: ['href', 'title', 'class'],
      img: ['src', 'alt', 'width', 'height', 'loading', 'decoding', 'title'],
      th: ['scope'],
    },
    allowedClasses: {
      details: ['sidenote'],
      span: ['sidenote-speaker', 'sidenote-title'],
      div: ['sidenote-body', 'table-scroll'],
      figure: ['editorial-figure', 'editorial-figure--portrait'],
      p: ['figure-caption', 'figure-credit'],
      table: ['data-table'],
      a: ['editorial-video'],
    },
    transformTags: {
      div: (tagName, attribs) => {
        const next = { ...attribs };
        const isTableScroll = next.class?.split(/\s+/).includes('table-scroll');
        if (!isTableScroll) {
          delete next.role;
          delete next['aria-label'];
          delete next.tabindex;
        } else {
          if (next.role !== 'region') delete next.role;
          if (next.tabindex !== '0') delete next.tabindex;
        }
        return { tagName, attribs: next };
      },
    },
    allowedSchemes: ['http', 'https'],
    allowProtocolRelative: false,
  });
}

function safeDecodeMediaSrc(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    throw new Error('图片路径编码无效 ' + raw);
  }
}

async function prepare(folder: string, md: string, textOnly = false) {
  const front = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(md);
  if (!front) throw new Error('缺少 YAML 头部');
  const data = workFrontmatterSchema.parse(parse(front[1]!));
  const body = md.slice(front[0].length);
  if (data.status !== 'ready' || body.trim().length < 40)
    throw new Error('只接收完整 ready 正文 ' + data.slug);
  const refs = new Map<string, Asset>();
  const pendingObjects = new Map<string, Buffer>();
  async function media(src: string, width?: number, height?: number) {
    if (textOnly) throw new Error('采编入口只接收纯文字稿');
    let a = refs.get(src);
    if (!a) {
      const bytes = readFileSync(within(folder, mediaPath(src)));
      const { width: w, height: h, format, compression } = await sharp(bytes).metadata();
      if (!format || !['jpeg', 'png', 'webp', 'gif', 'heif'].includes(format))
        throw new Error('图片格式不支持 ' + src);
      if (
        typeof w !== 'number' ||
        !Number.isInteger(w) ||
        w <= 0 ||
        typeof h !== 'number' ||
        !Number.isInteger(h) ||
        h <= 0
      ) {
        throw new Error('图片尺寸无效 ' + src);
      }
      const hash = digest(bytes);
      // Defer writing objects until all entries and issues pass validation.
      pendingObjects.set(hash, bytes);
      const mime =
        format === 'heif' ? (compression === 'av1' ? 'image/avif' : 'image/heif') : 'image/' + format;
      a = {
        hash,
        bytes: bytes.length,
        mime,
        width: w,
        height: h,
      };
      refs.set(src, a);
    }
    if ((width !== undefined && a.width !== width) || (height !== undefined && a.height !== height))
      throw new Error('图片尺寸不符 ' + src);
    return '/media/' + a.hash;
  }
  for (const image of [data.cover, ...data.photos]) {
    if (image) image.src = await media(image.src, image.width, image.height);
  }
  const html = renderSanitizedHtml(body);
  const $ = load(html, null, false);
  for (const el of $('img').toArray()) {
    const img = $(el);
    const src = safeDecodeMediaSrc(img.attr('src') ?? '');
    const url = await media(
      src,
      img.attr('width') ? Number(img.attr('width')) : undefined,
      img.attr('height') ? Number(img.attr('height')) : undefined,
    );
    const a = refs.get(src)!;
    img.attr({ src: url, width: String(a.width), height: String(a.height) });
  }
  for (const el of $('a[href^="/images/"]').toArray()) {
    const a = $(el);
    a.attr('href', await media(safeDecodeMediaSrc(a.attr('href')!)));
  }
  const headings: StoredWork['headings'] = [];
  const seen = new Map<string, number>();
  $('h2,h3,p,li,blockquote').each((_, el) => {
    const text = $(el).text().trim();
    const key = 'part-' + digest(text).slice(0, 16);
    const serial = seen.get(key) ?? 0;
    seen.set(key, serial + 1);
    const slug = serial ? key + '-' + serial : key;
    $(el).attr('id', slug);
    if (el.name === 'h2' || el.name === 'h3')
      headings.push({ slug, text, depth: Number(el.name[1]) });
  });
  const fingerprint = digest(JSON.stringify([md, [...refs].map(([k, v]) => [k, v.hash]).sort()]));
  return { md, data, html: $.html(), headings, refs, pendingObjects, fingerprint };
}

export function indexWork(db: DB, id: number, { data, html }: StoredWork) {
  const put = db.prepare('INSERT INTO sections(id,field,anchor,excerpt) VALUES (?,?,?,?)');
  const index = db.prepare('INSERT INTO search(rowid,tokens) VALUES (?,?)');
  const add = (field: string, s: string, anchor = '') => {
    if (s.trim()) index.run(put.run(id, field, anchor, s.trim()).lastInsertRowid, tokens(s));
  };
  add('标题', data.title);
  add('导语', data.deck);
  if (data.subtitle) add('副标题', data.subtitle);
  data.aliases.forEach((s) => add('别称', s));
  data.questions.forEach((s) => add('问题', s));
  data.photos.forEach((p) => add('图注', p.caption, p.id));
  const $ = load(html, null, false);
  let anchor = '',
    section = '';
  for (const node of $.root().contents().toArray()) {
    const el = $(node);
    if (el.is('h2,h3')) {
      add('正文', section, anchor);
      anchor = el.attr('id')!;
      section = '';
    }
    section += el.text() + ' ';
  }
  add('正文', section, anchor);
}

function save(db: DB, entry: Awaited<ReturnType<typeof prepare>>) {
  const { data, md, html, headings, refs, fingerprint } = entry;
  const existing = db
    .prepare('SELECT fingerprint FROM versions WHERE slug=? AND version=?')
    .get(data.slug, data.version);
  if (existing) {
    if (existing.fingerprint !== fingerprint)
      throw new Error('已冻结版本冲突 ' + data.slug + ' ' + data.version);
    return;
  }
  const id = Number(
    db
      .prepare(
        'INSERT INTO versions(slug,version,md,data,html,headings,fingerprint) VALUES(?,?,?,?,?,?,?)',
      )
      .run(
        data.slug,
        data.version,
        md,
        JSON.stringify(data),
        html,
        JSON.stringify(headings),
        fingerprint,
      ).lastInsertRowid,
  );
  for (const [src, a] of refs) {
    db.prepare('INSERT OR IGNORE INTO objects VALUES(?,?,?)').run(a.hash, a.bytes, a.mime);
    db.prepare('INSERT INTO refs VALUES(?,?,?)').run(id, src, a.hash);
  }
  // Keep `current` pointing at the latest imported revision; readableWork/search/daily filter via releasedIds.
  db.prepare('INSERT INTO current VALUES(?,?) ON CONFLICT(slug) DO UPDATE SET id=excluded.id').run(
    data.slug,
    id,
  );
  indexWork(db, id, entry);
}

function checkRelations(db: DB, data: WorkFrontmatter) {
  for (const r of data.relatedWorks) {
    if (r.slug === data.slug || !db.prepare('SELECT 1 FROM current WHERE slug=?').get(r.slug))
      throw new Error('无效关联 ' + r.slug);
  }
}

export async function importFolder(db: DB, root: string, input: string, demo = false) {
  const base = demo ? 'apps/magazine/sites/demo/content/' : '';
  const files = (sub: string, ext: string) => {
    const dir = path.join(input, base + sub);
    if (!existsSync(dir)) return [];
    return readdirSync(within(input, base + sub))
      .filter((f) => f.endsWith(ext))
      .sort()
      .map((f) => within(input, base + sub + '/' + f))
      .filter((full) => statSync(full).isFile());
  };
  const entries: Awaited<ReturnType<typeof prepare>>[] = [];
  const slugs = new Set<string>();
  const exported = existsSync(path.join(input, 'versions'));
  if (exported) {
    for (const name of readdirSync(within(input, 'versions')).sort()) {
      const dir = within(input, 'versions/' + name);
      entries.push(await prepare(dir, readFileSync(within(dir, 'work.md'), 'utf8')));
    }
  } else {
    for (const file of files('works', '.md')) {
      const e = await prepare(
        demo ? within(input, 'apps/magazine/sites/demo/public') : input,
        readFileSync(file, 'utf8'),
      );
      if (slugs.has(e.data.slug)) throw new Error('同一批次不能包含两个当前版本 ' + e.data.slug);
      slugs.add(e.data.slug);
      entries.push(e);
    }
  }
  const issues = files('issues', '.json').map((f) =>
    issueDataSchema.parse(JSON.parse(readFileSync(f, 'utf8'))),
  );
  if (!entries.length && !issues.length) throw new Error('没有可导入的作品或期次');
  // Install validated objects before committing so invalid packages never leave orphan blobs,
  // and concurrent imports sharing content-addressed hashes never unlink each other's files.
  for (const e of entries) {
    for (const [hash, bytes] of e.pendingObjects) {
      install(objectFile(root, hash), bytes, hash);
    }
  }
  transaction(db, () => {
    if (exported && db.prepare('SELECT 1 FROM versions LIMIT 1').get())
      throw new Error('迁出包只允许导入空库');
    for (const e of entries) save(db, e);
    for (const e of entries) checkRelations(db, e.data);
    for (const item of issues) insertIssue(db, root, item);
  });
}

// Call from the same write transaction as the selection/import.
export function insertIssue(db: DB, root: string, item: IssueData) {
  if (!db.isTransaction) throw new Error('发刊需要事务');
  if (item.status !== 'issued') throw new Error('只接收 issued 期次');
  const json = JSON.stringify(item);
  const old = db
    .prepare('SELECT data FROM issues WHERE number=? OR day=?')
    .get(item.issueNumber, item.plannedDate);
  if (old) {
    if (old.data !== json) throw new Error('期号或计划日冲突 ' + item.issueCode);
    return;
  }
  db.prepare('INSERT INTO issues VALUES(?,?,?)').run(item.issueNumber, item.plannedDate, json);
  const used = new Set<string>();
  for (const key of ['leadWork', 'knowledgeWork', 'discoveryWork', 'artWork'] as const) {
    const slot = item[key];
    if (!slot) continue;
    const found = db
      .prepare('SELECT id FROM versions WHERE slug=? AND version=?')
      .get(slot.slug, slot.version);
    if (!found || used.has(slot.slug)) throw new Error('期次版本不存在或重复 ' + slot.slug);
    used.add(slot.slug);
    checkMedia(db, root, Number(found.id));
    db.prepare('INSERT INTO slots VALUES(?,?,?)').run(item.issueNumber, key, found.id!);
  }
}

// Editorial drafts are text-only. Never interpret a draft image path against private data.
export async function addReviewedText(db: DB, _root: string, md: string, claim: string) {
  const entry = await prepare('', md, true);
  const { data } = entry;
  const visible = load(entry.html, null, false).root().text().trim();
  if (visible.length < 40 || !visible.includes(claim))
    throw new Error('可见正文缺少已核对的句子或正文不足');
  transaction(db, () => {
    const original = db
      .prepare('SELECT data FROM current JOIN versions USING(id,slug) WHERE slug=?')
      .get(data.slug);
    if (original) {
      const current: WorkFrontmatter = JSON.parse(String(original.data));
      const curUrls = new Set(current.sources.map((s) => s.url));
      const nextUrls = new Set(data.sources.map((s) => s.url));
      const sameUrls =
        curUrls.size > 0 &&
        curUrls.size === nextUrls.size &&
        [...curUrls].every((u) => nextUrls.has(u));
      if (!current.reviewDigest || !sameUrls)
        throw new Error('作品标识已被其他来源使用');
    }
    if (data.sourceDigest) {
      const dupDigest = db
        .prepare(
          `SELECT DISTINCT slug FROM versions WHERE slug <> ? AND json_extract(data,'$.sourceDigest') = ? LIMIT 1`,
        )
        .get(data.slug, data.sourceDigest);
      if (dupDigest) throw new Error('重复来源，已用于 ' + dupDigest.slug);
    }
    const urls = [...new Set(data.sources.map((s) => s.url))];
    if (urls.length > 0) {
      const placeholders = urls.map(() => '?').join(',');
      const dupUrl = db
        .prepare(
          `SELECT DISTINCT slug FROM versions, json_each(versions.data,'$.sources') AS s
          WHERE slug <> ? AND json_extract(s.value,'$.url') IN (${placeholders})
          LIMIT 1`,
        )
        .get(data.slug, ...urls);
      if (dupUrl) throw new Error('重复来源，已用于 ' + dupUrl.slug);
    }
    save(db, entry);
    checkRelations(db, data);
  });
}
