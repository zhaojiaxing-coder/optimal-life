import assert from 'node:assert/strict';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { openStudy, openLibrary, objectFile } from '@server/storage/database';
import { importFolder } from '@server/storage/import';
import { snapshot, restore } from '@server/storage/archive';
import { activate, change, describe, selection, ShareConflictError } from '@server/storage/sharing';
import { buildShared, currentSite } from '@server/shared/build';
import { serve } from '@scripts/static-server';

// docs/system-research D1–D4: no ambient bookcase, old version pinned, no mixed release.
const tmp = mkdtempSync(join(tmpdir(), 'optimal-selection-'));
const root = join(tmp, 'library'),
  input = join(tmp, 'package');
const slug = 'tomato-chilling-comparison';
let db = openLibrary(root, true);
try {
  await importFolder(db, root, process.cwd(), true);
  db.exec('DROP TABLE shared_build; DROP TABLE publications; PRAGMA user_version=1');
  db.close();
  db = openLibrary(root);
  assert.equal(db.prepare('PRAGMA user_version').get()?.user_version, 2);
  assert.equal(selection(db, root).entries.length, 0);
  const state = (version = '1.0') => describe(db, slug, version);
  const act = (
    action: 'queue' | 'approve' | 'withdraw',
    version = '1.0',
    token = state(version).token,
    assets = state(version).assets,
  ) => change(db, root, { action, slug, version, token, confirmed: true, assets });
  const before = state();
  assert.equal(before.status, 'private');
  assert.equal(before.assets.length, 2);
  assert.throws(
    () => act('approve'),
    (e) => e instanceof ShareConflictError && /待确认/.test(e.message),
  );
  act('queue');
  assert.throws(
    () => act('approve', '1.0', before.token),
    (e) => e instanceof ShareConflictError && /刷新/.test(e.message),
  );
  assert.throws(
    () => act('approve', '1.0', state().token, []),
    (e) => e instanceof ShareConflictError && /逐张/.test(e.message),
  );
  assert.equal(selection(db, root).entries.length, 0);
  act('approve');
  const first = await buildShared(root);
  const read = (dir: string, name: string) => readFileSync(join(dir, name), 'utf8');
  const article = 'works/' + slug + '/index.html';
  assert.match(read(first, article), /冷藏/);
  for (const path of ['index.html', article, 'search.json']) {
    assert.doesNotMatch(
      read(first, path),
      /第 01 期|私人桌面|晨间未公开|morning-route|paris-movable|私人独有|书房|仅留在采编区/,
    );
  }
  assert.equal(existsSync(join(first, 'works/morning-route-two-streets')), false);
  assert.equal(state().status, 'published');
  assert.equal(currentSite(root), first);
  const photo = objectFile(root, state().assets[0]!);
  const bytes = readFileSync(photo);
  writeFileSync(photo, 'corrupt');
  await assert.rejects(buildShared(root), /图片/);
  assert.equal(currentSite(root), first);
  writeFileSync(photo, bytes);
  mkdirSync(join(input, 'works'), { recursive: true });
  cpSync('apps/magazine/sites/demo/public/images', join(input, 'images'), { recursive: true });
  const md = readFileSync('apps/magazine/sites/demo/content/works/' + slug + '.md', 'utf8');
  const v2 =
    md
      .replaceAll('version: "1.0"', 'version: "2.0"')
      .replace('status: ready', 'status: ready\ndailyIntro: 仅留在采编区') +
    '\n\n私人独有修订内容。';
  writeFileSync(join(input, 'works/next.md'), v2);
  await importFolder(db, root, input);
  assert.equal(state('2.0').status, 'private');
  assert.equal(selection(db, root).entries[0]?.data.version, '1.0');
  act('queue', '2.0');
  assert.equal(selection(db, root).entries[0]?.data.version, '1.0');
  act('approve', '2.0');
  assert.equal(currentSite(root), first);
  const second = await buildShared(root);
  assert.equal(existsSync(first), false);
  assert.match(read(second, article), /私人独有修订内容/);
  assert.doesNotMatch(read(second, article), /仅留在采编区/);
  assert.equal(state().status, 'withdrawn');
  openStudy(root, true).close();
  const backup = await snapshot(root, join(tmp, 'backup'));
  const key = selection(db, root).key;
  const oldToken = state('2.0').token;
  act('withdraw', '2.0');
  assert.throws(() => act('queue', '2.0', oldToken), /刷新/);
  assert.throws(() => currentSite(root), /重新生成/);
  assert.equal(existsSync(second), false);
  assert.throws(() => activate(db, root, key, 'release-old'), /变化/);
  const restored = join(tmp, 'restored');
  await restore(backup, restored);
  const old = openLibrary(restored);
  assert.equal(selection(old, restored).entries.length, 0);
  assert.equal(old.prepare('SELECT count(*) n FROM versions').get()?.n, 5);
  old.close();
  const empty = await buildShared(root);
  assert.equal(existsSync(join(empty, article)), false);
  assert.deepEqual(JSON.parse(read(empty, 'search.json')), []);
  assert.equal(db.prepare('SELECT count(*) n FROM versions').get()?.n, 5);
  const draftPath = join(input, 'works/next.md');
  writeFileSync(
    draftPath,
    v2.replaceAll('version: "2.0"', 'version: "3.0"') + '\n\n[我的收藏](/study/)',
  );
  await importFolder(db, root, input);
  act('queue', '3.0');
  assert.throws(() => act('approve', '3.0'), /内部引用/);
  assert.equal(selection(db, root).entries.length, 0);

  // static-server hardening: symlink escape blocked, non-GET/HEAD -> 405, security headers present.
  const secretFile = join(tmp, 'secret.txt');
  writeFileSync(secretFile, 'do-not-leak');
  const distDir = join(tmp, 'dist');
  mkdirSync(distDir, { recursive: true });
  writeFileSync(join(distDir, 'index.html'), '<h1>ok</h1>');
  writeFileSync(join(distDir, 'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  symlinkSync(secretFile, join(distDir, 'escape.txt'));
  const server = serve(() => distDir, 0);
  await once(server, 'listening');
  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const url = `http://127.0.0.1:${addr.port}`;
    const okRes = await fetch(url + '/');
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(okRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(okRes.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(okRes.headers.get('cache-control'), 'no-store');
    const svgRes = await fetch(url + '/icon.svg');
    assert.equal(svgRes.status, 200);
    assert.match(svgRes.headers.get('content-security-policy')!, /default-src 'none'/);
    const escRes = await fetch(url + '/escape.txt');
    assert.equal(escRes.status, 404);
    const badMethod = await fetch(url + '/', { method: 'POST' });
    assert.equal(badMethod.status, 405);
    assert.equal(badMethod.headers.get('allow'), 'GET, HEAD');
  } finally {
    server.close();
    await once(server, 'close');
  }
  console.log('通过 · 旧库升级、默认私人、逐图确认、并发冲突、冻结版本、构建失败与撤回');
} finally {
  db.close();
  rmSync(tmp, { recursive: true, force: true });
}
