import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Exercise the actual commands without including changes from the developer's checkout.
const cwd = mkdtempSync(join(tmpdir(), 'optimal-verify-'));
const tsx = resolve('node_modules/.bin/tsx');
try {
  execFileSync('git', ['init', '-q'], { cwd });
  for (const dir of ['scripts', 'shared', 'server', 'private', 'src']) {
    mkdirSync(join(cwd, dir));
  }
  writeFileSync(join(cwd, 'scripts/start-private.ts'), '');
  const plan = execFileSync(tsx, [resolve('scripts/verify.ts'), '--changed', '--dry-run'], {
    cwd, encoding: 'utf8',
  });
  assert.match(plan, /build:private:/);
  assert.match(plan, /e2e:changed: .*tests\/private-rebuild\.spec\.ts.*after: .*build:private/);

  copyFileSync('tsconfig.json', join(cwd, 'tsconfig.json'));
  const check = (statement: string) => {
    writeFileSync(join(cwd, 'shared/page.astro'), `---\n${statement}\n---\n`);
    return spawnSync(tsx, [resolve('scripts/check-boundaries.ts')], { cwd, encoding: 'utf8' });
  };
  const valid = check("import type { StoredWork } from '@server/storage/read'");
  assert.equal(valid.status, 0, valid.stderr);
  for (const statement of [
    "import { work } from '@server/storage/read'",
    "export { work } from '../server/storage/read'",
    "await import('server/storage/read')",
  ]) {
    const invalid = check(statement);
    assert.equal(invalid.status, 1, statement);
    assert.match(invalid.stderr, /shared\/page\.astro/);
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
