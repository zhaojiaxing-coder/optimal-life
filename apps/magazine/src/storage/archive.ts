import { backup } from 'node:sqlite';
import {
  chmodSync,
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
  fileDigestSync,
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
    const file = objectFile(root, hash);
    const { hash: actualHash, bytes: actualBytes } = fileDigestSync(file);
    if (actualBytes !== Number(row.bytes) || actualHash !== hash) throw new Error('图片损坏 ' + hash);
    if (target) install(objectFile(target, hash), readFileSync(file), hash);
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
  chmodSync(dir, 0o700);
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
        chmodSync(dest, 0o600);
      } finally {
        db.close();
      }
      manifest[name] = fileDigestSync(dest).hash;
    }
    // Only take validated overrides referencing versions present in this snapshot.
    const copy = openLibrary(dir, false, true);
    try {
      const editions = listOverriddenEditions(copy, { root }).map(({ resolved }) => resolved.issue);
      if (editions.length) {
        const file = join(dir, 'editions.json');
        writeFileSync(file, JSON.stringify(editions), { mode: 0o600 });
        manifest['editions.json'] = fileDigestSync(file).hash;
      }
    } finally {
      copy.close();
    }
    verify(dir, root, base);
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest), { mode: 0o600 });
  });
  return target;
}

export async function restore(from: string, target: string, objectsDir = dirname(dirname(from))) {
  from = outside(from);
  const manifest = JSON.parse(readFileSync(join(from, 'manifest.json'), 'utf8'));
  await fresh(target, async (dir) => {
    for (const file of files) {
      const dest = join(dir, file);
      copyFileSync(join(from, file), dest);
      chmodSync(dest, 0o600);
      if (fileDigestSync(dest).hash !== manifest[file]) throw new Error('快照摘要不符 ' + file);
    }
    // A snapshot may predate a withdrawal. Restore the history, never a live grant.
    const db = openLibrary(dir);
    try {
      checkObjects(db, outside(objectsDir), dir);
      if (Object.hasOwn(manifest, 'editions.json')) {
        const raw = readFileSync(join(from, 'editions.json'));
        if (digest(raw) !== manifest['editions.json']) throw new Error('换刊快照摘要不符');
        const editions = issueDataSchema.array().parse(JSON.parse(raw.toString('utf8')));
        const folder = join(dir, 'editorial', 'editions');
        mkdirSync(folder, { recursive: true, mode: 0o700 });
        for (const item of editions) {
          writeFileSync(join(folder, item.issueNumber + '.json'), JSON.stringify(item), {
            flag: 'wx',
            mode: 0o600,
          });
          if (!readEdition(db, item.issueNumber, { root: dir, day: item.issuedAt })?.isOverridden)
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
      mkdirSync(join(dir, 'versions'), { mode: 0o700 });
      mkdirSync(join(dir, 'issues'), { mode: 0o700 });
      for (const row of db.prepare('SELECT id,md FROM versions ORDER BY id').iterate()) {
        const version = join(dir, 'versions', String(row.id).padStart(12, '0'));
        mkdirSync(version, { mode: 0o700 });
        writeFileSync(join(version, 'work.md'), String(row.md), { mode: 0o600 });
        for (const ref of db.prepare('SELECT * FROM refs WHERE id=?').all(row.id!)) {
          const hash = String(ref.hash);
          const file = join(version, mediaPath(String(ref.src)));
          const bytes = readFileSync(objectFile(root, hash));
          if (digest(bytes) !== hash) throw new Error('原图损坏 ' + hash);
          mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
          writeFileSync(file, bytes, { flag: 'wx', mode: 0o600 });
        }
      }
      for (const row of db.prepare('SELECT * FROM issues').iterate()) {
        writeFileSync(join(dir, 'issues', row.number + '.json'), String(row.data), { mode: 0o600 });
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
