import { createHash } from 'node:crypto';
import { backup } from 'node:sqlite';
import {
  createReadStream,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path, { dirname, join } from 'node:path';
import {
  type DB,
  digest,
  objectFile,
  openLibrary,
  openStudy,
  outside,
  transaction,
} from '@server/storage/database';
import { releasedIds, localDay } from '@server/library/work-queries';
import { issueDataSchema } from '@/lib/schemas';
import { listOverriddenEditions, readEdition } from '@server/publishing/edition';
import { install, mediaPath } from '@server/storage/import';

async function fileHash(file: string) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

function check(db: DB) {
  if (
    db.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok' ||
    db.prepare('PRAGMA foreign_key_check').get()
  )
    throw new Error('数据库完整性检查失败');
}

function checkObjects(db: DB, root: string, target?: string) {
  let count = 0;
  for (const row of db.prepare('SELECT hash,bytes FROM objects').iterate()) {
    const hash = String(row.hash);
    const bytes = readFileSync(objectFile(root, hash));
    if (bytes.length !== row.bytes || digest(bytes) !== hash) throw new Error('图片损坏 ' + hash);
    if (target) install(objectFile(target, hash), bytes, hash);
    count++;
  }
  return count;
}

export function verify(root: string, objectRoot = root, copyObjectsTo?: string) {
  const db = openLibrary(root, false, true);
  try {
    db.exec('BEGIN');
    check(db);
    const objects = checkObjects(db, objectRoot, copyObjectsTo);
    if (
      db
        .prepare(
          'SELECT 1 FROM issues WHERE NOT EXISTS (SELECT 1 FROM slots WHERE slots.number=issues.number AND position=?) LIMIT 1',
        )
        .get('leadWork')
    )
      throw new Error('期次缺少主文');
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name='search'").get())
      throw new Error('缺少索引，请重建');
    if (
      db
        .prepare(
          'SELECT 1 FROM sections LEFT JOIN search ON search.rowid=sections.rowid WHERE search.rowid IS NULL LIMIT 1',
        )
        .get() ||
      db
        .prepare(
          `SELECT 1 FROM (SELECT id FROM current UNION SELECT id FROM (${releasedIds}))
           LEFT JOIN sections USING(id) WHERE sections.id IS NULL LIMIT 1`,
        )
        .get(localDay())
    )
      throw new Error('检索条目不完整，请重建');
    const study = openStudy(root, false, true);
    try {
      check(study);
      for (const item of study
        .prepare('SELECT slug,version FROM progress UNION ALL SELECT slug,NULL FROM favorites')
        .iterate()) {
        if (
          !db
            .prepare('SELECT 1 FROM versions WHERE slug=? AND (? IS NULL OR version=?)')
            .get(item.slug!, item.version!, item.version!)
        )
          throw new Error('书房引用缺失 ' + item.slug);
      }
    } finally {
      study.close();
    }
    return {
      versions: Number(db.prepare('SELECT count(*) n FROM versions').get()?.n),
      issues: Number(db.prepare('SELECT count(*) n FROM issues').get()?.n),
      objects,
    };
  } finally {
    db.close();
  }
}

// Only publish a complete archive. An interrupted run never replaces an earlier snapshot.
async function fresh(target: string, run: (dir: string) => Promise<void>) {
  target = outside(target);
  if (existsSync(target)) throw new Error('目标已存在，拒绝覆盖 ' + target);
  mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
  const dir = mkdtempSync(target + '.partial-');
  try {
    await run(dir);
    renameSync(dir, target);
  } catch (e) {
    rmSync(dir, { recursive: true, force: true });
    throw e;
  }
}

const files = ['study.sqlite', 'reading.sqlite'] as const;
export async function snapshot(root: string, base: string) {
  base = outside(base);
  if (base === outside(root) || base.startsWith(outside(root) + path.sep))
    throw new Error('备份目录必须独立');
  const target = join(
    base,
    'snapshots',
    new Date().toISOString().replaceAll(':', '-') + '-' + crypto.randomUUID(),
  );
  await fresh(target, async (dir) => {
    const manifest: Record<string, string> = {};
    // Reading versions are append-only. Capture the referencing study first.
    for (const name of files) {
      const db = (name === 'reading.sqlite' ? openLibrary : openStudy)(root, false, true);
      const dest = join(dir, name);
      try {
        await backup(db, dest);
      } finally {
        db.close();
      }
      manifest[name] = await fileHash(dest);
    }
    // Only take validated overrides referencing versions present in this snapshot.
    const copy = openLibrary(dir, false, true);
    try {
      const editions = listOverriddenEditions(copy, { root }).map(({ resolved }) => resolved.issue);
      if (editions.length) {
        const file = join(dir, 'editions.json');
        writeFileSync(file, JSON.stringify(editions));
        manifest['editions.json'] = await fileHash(file);
      }
    } finally {
      copy.close();
    }
    verify(dir, root, base);
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest));
  });
  return target;
}

export async function restore(from: string, target: string) {
  from = outside(from);
  const manifest = JSON.parse(readFileSync(join(from, 'manifest.json'), 'utf8'));
  await fresh(target, async (dir) => {
    for (const file of files) {
      const dest = join(dir, file);
      copyFileSync(join(from, file), dest);
      if ((await fileHash(dest)) !== manifest[file]) throw new Error('快照摘要不符 ' + file);
    }
    // A snapshot may predate a withdrawal. Restore the history, never a live grant.
    const db = openLibrary(dir);
    try {
      checkObjects(db, dirname(dirname(from)), dir);
      if (Object.hasOwn(manifest, 'editions.json')) {
        const raw = readFileSync(join(from, 'editions.json'));
        if (digest(raw) !== manifest['editions.json']) throw new Error('换刊快照摘要不符');
        const editions = issueDataSchema.array().parse(JSON.parse(raw.toString('utf8')));
        const folder = join(dir, 'editorial', 'editions');
        mkdirSync(folder, { recursive: true });
        for (const item of editions) {
          writeFileSync(join(folder, item.issueNumber + '.json'), JSON.stringify(item), { flag: 'wx' });
          if (!readEdition(db, item.issueNumber, { root: dir })?.isOverridden)
            throw new Error('无法恢复换刊编排 ' + item.issueNumber);
        }
      }
      transaction(db, () =>
        db.exec(`DELETE FROM shared_build;
        UPDATE publications SET visibility='private',status='withdrawn',withdrawn_at=unixepoch()
          WHERE status IN ('approved','published');`),
      );
    } finally {
      db.close();
    }
    verify(dir);
  });
}

export async function exportLibrary(root: string, target: string) {
  await fresh(target, async (dir) => {
    const db = openLibrary(root, false, true);
    try {
      db.exec('BEGIN');
      mkdirSync(join(dir, 'versions'));
      mkdirSync(join(dir, 'issues'));
      for (const row of db.prepare('SELECT id,md FROM versions ORDER BY id').iterate()) {
        const version = join(dir, 'versions', String(row.id).padStart(12, '0'));
        mkdirSync(version);
        writeFileSync(join(version, 'work.md'), String(row.md));
        for (const ref of db.prepare('SELECT * FROM refs WHERE id=?').all(row.id!)) {
          const hash = String(ref.hash);
          const file = join(version, mediaPath(String(ref.src)));
          const bytes = readFileSync(objectFile(root, hash));
          if (digest(bytes) !== hash) throw new Error('原图损坏 ' + hash);
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, bytes, { flag: 'wx' });
        }
      }
      for (const row of db.prepare('SELECT * FROM issues').iterate()) {
        writeFileSync(join(dir, 'issues', row.number + '.json'), String(row.data));
      }
    } finally {
      db.close();
    }
  });
}

// Keep this separate from exportLibrary: normal editorial exports never contain study data.
export async function exportStudy(root: string, target: string) {
  await fresh(target, async (dir) => {
    const db = openStudy(root, false, true);
    try {
      db.exec('BEGIN');
      check(db);
      const data = {
        format: 1,
        favorites: db.prepare('SELECT * FROM favorites ORDER BY slug').all(),
        progress: db.prepare('SELECT * FROM progress ORDER BY slug').all(),
      };
      writeFileSync(join(dir, 'study.json'), JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
    } finally {
      db.close();
    }
  });
}
