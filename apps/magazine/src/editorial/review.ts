import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { type DB, digest, outside } from '../storage/database';
import { addReviewedText, install } from '../storage/import';
import { assessReading, effectiveVisibleChars } from '@server/publishing/reading-length';
import { localDay } from '@server/library/work-queries';
import { jobs } from '../sources/catalog';
import { trustedChapter } from '../sources/discovery';
import { needsReview, type Article } from '../sources/service';

function file(root: string, sub: string, name: string) {
  return outside(join(root, 'editorial', sub, name + '.json'));
}
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
function keep(path: string, value: unknown) {
  const bytes = Buffer.from(JSON.stringify(value, null, 2) + '\n');
  install(path, bytes, digest(bytes));
}

export function list(root: string) {
  const index = file(root, 'sources', 'index');
  if (!existsSync(index)) throw new Error('还没有采编书架，请运行 pnpm sources');
  return read(index).articles as Array<Omit<Article, 'body'> & { offline: boolean }>;
}
export function candidates(root: string, db?: DB) {
  const seen = new Set<string>();
  if (db) {
    for (const row of db
      .prepare(
        `SELECT json_extract(v.data,'$.sourceDigest') AS digest,
      json_extract(s.value,'$.url') AS url FROM versions v, json_each(v.data,'$.sources') AS s`,
      )
      .iterate()) {
      seen.add(String(row.url));
      if (row.digest) seen.add(String(row.digest));
    }
  }
  return list(root).map((a) => {
    let status = '可建稿';
    if (seen.has(a.digest) || seen.has(a.url)) status = '已采用';
    else if (!a.offline) status = '仅线索';
    else if (needsReview(a.topic)) status = '待专项核实';
    else {
      try {
        const { path } = inspect(root, a);
        if (existsSync(path)) status = '已有草稿';
      } catch {
        status = '待复查';
      }
    }
    return { id: a.digest.slice(0, 10), status, topic: a.topic, title: a.title };
  });
}

function source(root: string, id: string) {
  if (!/^[a-f0-9]{8,64}$/.test(id)) throw new Error('请提供至少八位候选摘要');
  const matched = list(root).filter((a) => a.digest.startsWith(id));
  if (matched.length !== 1) throw new Error('候选不存在或摘要不唯一');
  return inspect(root, matched[0]!);
}

function inspect(root: string, meta: Omit<Article, 'body'>) {
  const job = jobs.find((j) => j.url === meta.url) ?? trustedChapter(meta);
  const state = read(file(root, 'sources', digest(meta.url)));
  if (state.failure) throw new Error('最近核查失败，留待复核');
  const a: Article = state.article;
  if (
    !job ||
    !a ||
    a.url !== meta.url ||
    a.digest !== meta.digest ||
    !/^[a-f0-9]{64}$/.test(a.digest) ||
    a.title !== meta.title ||
    !job.titleMatch.test(a.title) ||
    job.publisher !== a.publisher ||
    job.topic !== a.topic
  )
    throw new Error('来源与清单不符，重新核查候选');
  if (!a.body?.trim()) throw new Error('仅有线索，缺少可核对的原文正文');
  const licenses = {
    saylor: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
    hawaii: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    markdown: 'MIT',
  };
  if (
    !job.format ||
    a.license !== licenses[job.format] ||
    !a.basis ||
    a.basis !== (job.licensePage ?? job.url) ||
    (job.format === 'markdown' && !a.notice)
  )
    throw new Error('缺少许可依据');
  const observation = digest(
    JSON.stringify([
      a.url,
      a.title,
      a.author,
      a.publisher,
      a.topic,
      a.language,
      a.published,
      a.digest,
      a.license,
      a.basis,
      a.notice,
      digest(a.body),
    ]),
  );
  return { article: a, observation, path: file(root, 'drafts', observation) };
}

export function draft(root: string, id: string) {
  const { article, observation, path } = source(root, id);
  const snapshot = file(root, 'observations', observation);
  if (!existsSync(snapshot)) keep(snapshot, { observation, article });
  if (!existsSync(path))
    keep(path, {
      observation,
      source: article.url,
      media: article.media ?? [],
      slug: '',
      version: '1.0',
      dailySlot: 'leadWork',
      title: '',
      deck: '',
      question: article.guide ?? '',
      intro: '',
      author: '',
      risk: needsReview(article.topic) ? 'important' : 'pending',
      unresolved: [],
      claim: '',
      locator: '',
      note: '',
      body: '',
    });
  return path;
}

const field = z.string().regex(/\S/);
const fields = z.object({
  observation: field,
  source: field,
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  version: field,
  dailySlot: z.enum(['leadWork', 'knowledgeWork', 'discoveryWork', 'artWork']),
  title: field,
  deck: field,
  question: field,
  intro: z.string(),
  author: field,
  risk: z.enum(['ordinary', 'important', 'pending']),
  unresolved: z.array(field),
  claim: field.min(6),
  locator: field.min(8),
  note: field,
  body: field.min(80),
});

export function review(root: string, id: string) {
  const { article, observation, path } = source(root, id);
  if (!existsSync(path)) throw new Error('尚未建稿或来源有变化，请重新建稿');
  const raw = readFileSync(path, 'utf8');
  const data = fields.parse(JSON.parse(raw));
  if (data.observation !== observation || data.source !== article.url)
    throw new Error('来源有变化');
  if (data.risk !== 'ordinary' || needsReview(article.topic) || data.unresolved.length)
    throw new Error('待审，请补充独立核验或处理未决问题');
  if (data.locator.trim().length < 8 || !article.body!.includes(data.locator.trim()))
    throw new Error('原文中找不到依据定位');
  if (!data.body.includes(data.claim)) throw new Error('稿件中找不到所核对的句子');
  if (!/\p{Script=Han}/u.test(data.body) || data.body.trim() === article.body!.trim())
    throw new Error('只接收独立撰写的中文稿件');
  const depth = assessReading(effectiveVisibleChars(data.body), data.dailySlot === 'leadWork');
  if (depth.reason) throw new Error(depth.reason);
  if (article.media?.length)
    throw new Error('原文含图表或视频，请逐项核实授权，配图或注明原站入口后走图文导入。');
  const hash = digest(JSON.stringify([observation, digest(raw)]));
  return { hash, data, article, minutes: depth.minutes };
}

export async function approve(
  db: DB,
  root: string,
  id: string,
  hash: string,
  by: 'machine' | 'owner',
) {
  const checked = review(root, id);
  if (checked.hash !== hash) throw new Error('稿件有变化，须重新核对');
  const { data: d, article: a } = checked;
  const receipt = file(root, 'reviews', hash + '-' + by);
  const stamp = existsSync(receipt) ? read(receipt) : undefined;
  const at = stamp?.at ?? new Date().toISOString();
  const day = stamp?.day ?? localDay(new Date(at));
  const meta = {
    slug: d.slug,
    version: d.version,
    title: d.title,
    deck: d.deck,
    authors: [{ name: d.author }],
    status: 'ready',
    kind: 'essay',
    processingMode: 'original',
    topic: a.topic,
    publishedAt: day,
    readingMinutes: checked.minutes,
    dailySlot: d.dailySlot,
    dailyIntro: d.intro || undefined,
    reviewDigest: hash,
    sourceDigest: a.digest,
    questions: [d.question],
    sources: [
      {
        title: a.title,
        url: a.url,
        author: a.author || undefined,
        publisher: a.publisher,
        language: a.language,
        accessNote: '已对照本机留存的原文，链接指向原站。',
        verifiedAt: day,
      },
    ],
    revisionLog: [{ version: d.version, date: day, summary: '私人阅读版' }],
  };
  const md = '---\n' + JSON.stringify(meta) + '\n---\n' + d.body.trim() + '\n';
  // Keep the decision separately from the actual import. A retry can safely reuse it.
  keep(receipt, {
    at,
    day,
    by,
    hash,
    data: d,
    source: { url: a.url, title: a.title, digest: a.digest, license: a.license, basis: a.basis },
    markdownDigest: digest(md),
  });
  await addReviewedText(db, root, md, d.claim);
  return d.slug;
}
