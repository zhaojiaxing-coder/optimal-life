import { createHash } from 'node:crypto';
import { readFileSync, chmodSync, existsSync, mkdirSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type DB = DatabaseSync;
export const digest = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');

export function outside(dir: string) {
  const target = path.resolve(dir);
  let parent = target;
  while (!existsSync(parent)) parent = path.dirname(parent);
  const actual = path.resolve(realpathSync(parent), path.relative(parent, target));
  const repo = realpathSync(process.cwd());
  const rel = path.relative(repo, actual);
  if (!rel || (!rel.startsWith('..' + path.sep) && !path.isAbsolute(rel))) {
    throw new Error('私人数据必须存放在代码仓库以外');
  }
  return actual;
}

export function home() {
  const base = process.platform === 'darwin' ? 'Library/Application Support' : '.local/share';
  return outside(process.env.OPTIMAL_LIFE_HOME || path.join(homedir(), base, 'Optimal Life'));
}

export function objectFile(root: string, hash: string) {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error('非法对象摘要');
  return outside(path.join(root, 'objects', hash.slice(0, 2), hash.slice(2, 4), hash));
}

export function transaction<T>(db: DB, run: () => T) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const value = run();
    db.exec('COMMIT');
    return value;
  } catch (e) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw e;
  }
}

export const indexSchema = `
  CREATE TABLE sections(
    rowid INTEGER PRIMARY KEY, id INTEGER NOT NULL REFERENCES versions,
    field TEXT NOT NULL, anchor TEXT NOT NULL, excerpt TEXT NOT NULL
  );
  CREATE INDEX sections_by_version ON sections(id);
  CREATE VIRTUAL TABLE search USING fts5(tokens,content='',contentless_delete=1);
  CREATE TRIGGER remove_tokens AFTER DELETE ON sections BEGIN
    DELETE FROM search WHERE rowid=old.rowid;
  END;
`;
const reading = `
  CREATE TABLE versions(
    id INTEGER PRIMARY KEY,slug TEXT NOT NULL,version TEXT NOT NULL,
    md TEXT NOT NULL, data TEXT NOT NULL, html TEXT NOT NULL, headings TEXT NOT NULL,
    fingerprint TEXT NOT NULL, UNIQUE(slug,version), UNIQUE(slug,id)
  );
  CREATE TABLE current(slug TEXT PRIMARY KEY,id INTEGER UNIQUE NOT NULL,
    FOREIGN KEY(slug,id) REFERENCES versions(slug,id));
  CREATE TABLE issues(number INTEGER PRIMARY KEY, day TEXT NOT NULL UNIQUE, data TEXT NOT NULL);
  CREATE TABLE slots(number INTEGER REFERENCES issues, position TEXT, id INTEGER REFERENCES versions,
    PRIMARY KEY(number,position), UNIQUE(number,id));
  CREATE INDEX by_work ON slots(id, number DESC);
  CREATE TABLE objects(hash TEXT PRIMARY KEY, bytes INTEGER NOT NULL, mime TEXT NOT NULL);
  CREATE TABLE refs(id INTEGER REFERENCES versions, src TEXT, hash TEXT NOT NULL REFERENCES objects,
    PRIMARY KEY(id,src));
  CREATE INDEX by_hash ON refs(hash);
  ${indexSchema}
`;
// Content and publication decisions have separate lifetimes. No row means private.
const sharing = `
  CREATE TABLE publications(
    id INTEGER PRIMARY KEY, slug TEXT NOT NULL, version_id INTEGER NOT NULL,
    visibility TEXT NOT NULL CHECK(visibility IN ('private','public')),
    status TEXT NOT NULL CHECK(status IN ('pending','approved','published','withdrawn')),
    fingerprint TEXT NOT NULL, assets TEXT NOT NULL,
    requested_at INTEGER NOT NULL DEFAULT(unixepoch()), approved_at INTEGER,
    published_at INTEGER, withdrawn_at INTEGER,
    FOREIGN KEY(slug,version_id) REFERENCES versions(slug,id),
    CHECK((visibility='public')=(status IN ('approved','published'))),
    CHECK(status NOT IN ('approved','published') OR approved_at IS NOT NULL),
    CHECK(status!='published' OR published_at IS NOT NULL)
  );
  CREATE UNIQUE INDEX shared_live ON publications(slug) WHERE status='published';
  CREATE UNIQUE INDEX shared_next ON publications(slug) WHERE status IN ('pending','approved');
  CREATE INDEX shared_history ON publications(version_id,id DESC);
  CREATE TABLE shared_build(singleton INTEGER PRIMARY KEY CHECK(singleton=1), release TEXT NOT NULL);
`;
const study = `
  CREATE TABLE favorites(slug TEXT PRIMARY KEY, saved INTEGER NOT NULL DEFAULT(unixepoch()));
  CREATE TABLE progress(slug TEXT PRIMARY KEY,version TEXT NOT NULL,anchor TEXT NOT NULL,
    updated INTEGER NOT NULL DEFAULT(unixepoch()));
`;

function open(root: string, name: string, schema: string, init: boolean, readOnly: boolean) {
  const file = outside(path.join(root, name));
  if (init) mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  if (!existsSync(file) && !init) throw new Error(`找不到 ${file}，请先初始化或从备份恢复`);
  const db = new DatabaseSync(file, { readOnly });
  if (init) chmodSync(file, 0o600);
  try {
    db.exec('PRAGMA busy_timeout=10000; PRAGMA foreign_keys=ON;');
    if (!readOnly) db.exec('PRAGMA journal_mode=WAL;');
    const version = () => db.prepare('PRAGMA user_version').get()?.user_version;
    if (version() === 0 && init)
      transaction(db, () => {
        if (version() === 0) db.exec(schema + 'PRAGMA user_version=1;');
      });
    if (name === 'reading.sqlite' && version() === 1 && !readOnly)
      transaction(db, () => {
        if (version() === 1) db.exec(sharing + 'PRAGMA user_version=2;');
      });
    if (!(version() === 1 || (name === 'reading.sqlite' && version() === 2)))
      throw new Error('数据结构版本不兼容，请先核对数据库版本');
    return db;
  } catch (e) {
    db.close();
    throw e;
  }
}
export function openStudy(root: string, init = false, readOnly = false) {
  return open(root, 'study.sqlite', study, init, readOnly);
}
export function openLibrary(root: string, init = false, readOnly = false) {
  return open(root, 'reading.sqlite', reading, init, readOnly);
}

export function checkMedia(db: DB, root: string, id: number) {
  for (const a of db.prepare('SELECT hash FROM refs WHERE id=?').all(id)) {
    if (digest(readFileSync(objectFile(root, String(a.hash)))) !== a.hash)
      throw new Error('期次图片损坏');
  }
}
