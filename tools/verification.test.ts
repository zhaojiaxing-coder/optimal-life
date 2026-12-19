import { changedTasks, fastTasks, fullTasks } from './verification-plan';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// 目录重构之后，每个典型变更独立选取验证任务，防止全量验证掩盖漏跑。
for (const [path, expected] of [
  ['apps/magazine/src/search/search.ts', ['test:storage', 'build:private', 'e2e:changed']],
  ['apps/magazine/src/storage/database.ts', ['test:storage', 'test:sharing', 'test:sources:rank', 'test:sources:prefs', 'e2e:changed']],
  ['apps/magazine/src/reader/lib/content.ts', ['test:storage', 'test:sharing', 'build:static', 'build:private', 'e2e:changed']],
  ['apps/magazine/src/publishing/reading-length.ts', ['test:daily', 'test:unit:edition']],
  ['apps/magazine/src/reader/components/ArticleSidebar.astro', ['build:private', 'build:static', 'e2e:changed']],
  ['apps/ai-radar/src/selection/policy.ts', ['test:ai-radar', 'typecheck:ai-radar', 'test:radar-browser']],
  ['apps/magazine/sites/curated/pages/index.astro', ['test:sharing', 'e2e:changed']],
  ['new-root-file.ts', ['check:boundaries']],
] as const) {
  const { tasks } = changedTasks([path]);
  for (const id of expected) assert.ok(tasks.some(task => task.id === id), path + ' → ' + id);
}
for (const tasks of [fastTasks(), fullTasks()]) {
  const ids = new Set(tasks.map(task => task.id));
  assert.equal(ids.size, tasks.length);
  for (const task of tasks) {
    for (const prerequisite of task.after ?? []) assert.ok(ids.has(prerequisite), prerequisite);
  }
}

// Exercise the actual commands without including changes from the developer's checkout.
const cwd = mkdtempSync(join(tmpdir(), 'optimal-verify-'));
const tsx = resolve('node_modules/.bin/tsx');
try {
  execFileSync('git', ['init', '-q'], { cwd });
  for (const dir of ['tools', 'apps/magazine/cli', 'apps/magazine/sites/curated', 'apps/magazine/src', 'apps/magazine/sites/private']) {
    mkdirSync(join(cwd, dir), { recursive: true });
  }
  // 仅改专栏时执行专栏自己的构建和测试，不必启动杂志。
  mkdirSync(join(cwd, 'apps/ai-radar'), { recursive: true });
  const radarFile = join(cwd, 'apps/ai-radar/index.ts');
  writeFileSync(radarFile, '');
  const radarPlan = execFileSync(tsx, [resolve('tools/verify.ts'), '--changed', '--dry-run'], {
    cwd, encoding: 'utf8',
  });
  assert.match(radarPlan, /test:ai-radar: .*apps\/ai-radar\/tests\/run-tests\.ts/);
  assert.match(radarPlan, /--dir apps\/ai-radar run build/);
  assert.doesNotMatch(radarPlan, /build:private:|astro:check:|test:storage:/);

  writeFileSync(join(cwd, 'apps/magazine/cli/start-private.ts'), '');
  const plan = execFileSync(tsx, [resolve('tools/verify.ts'), '--changed', '--dry-run'], {
    cwd, encoding: 'utf8',
  });
  assert.match(plan, /build:private:/);
  assert.match(plan, /e2e:changed: .*tests\/private-rebuild\.spec\.ts.*after: .*build:private/);

  copyFileSync('tsconfig.json', join(cwd, 'tsconfig.json'));
  // AI Radar §4：应用之间仅链接，类型和动态导入也不能穿透业务包。
  // 同一轮运行检查全部违规，避免每个反例都重启 TypeScript。
  const magazineFile = join(cwd, 'apps/magazine/sites/private/radar.ts');
  const curatedFile = join(cwd, 'apps/magazine/sites/curated/page.astro');
  const readerFile = join(cwd, 'apps/magazine/src/reader/bad.ts');
  const serverFile = join(cwd, 'apps/magazine/src/bad.ts');
  mkdirSync(join(cwd, 'apps/magazine/src/reader'), { recursive: true });
  const boundaries = () => spawnSync(tsx, [resolve('tools/check-boundaries.ts')], { cwd, encoding: 'utf8' });
  writeFileSync(curatedFile, "---\nimport type { StoredWork } from '@server/library/work-queries'\n---\n");
  const valid = boundaries();
  assert.equal(valid.status, 0, valid.stderr);
  const blocked = [
    [radarFile, "import type { StoredWork } from '@server/library/work-queries'", "export * from '../magazine/sites/curated/data'", "import 'tools/verify'"],
    [magazineFile, "await import('../../../ai-radar/index')", "import type { Edition } from '@optimal-life/ai-radar'", "import 'tools/verify'", "import '@curated/content'"],
    [curatedFile, "import { work } from '@server/library/work-queries'", "export { work } from '../../src/library/work-queries'", "await import('apps/magazine/src/library/work-queries')", "import '@private/db'"],
    [readerFile, "import { readFileSync } from 'node:fs'", "import '@private/db'", "import '@demo/content/issues/issue-01.json'"],
    [serverFile, "import '@private/db'", "import '@curated/content'"],
  ] as const;
  for (const [file, ...statements] of blocked) {
    const code = statements.join(';\n');
    writeFileSync(file, file === curatedFile ? '---\n' + code + '\n---\n' : code);
  }
  const invalid = boundaries();
  assert.equal(invalid.status, 1);
  for (const [file, ...statements] of blocked) {
    for (const statement of statements) {
      const moduleName = statement.split("'")[1]!;
      assert.ok(invalid.stderr.includes(file.slice(cwd.length + 1) + ': "' + moduleName + '"'), invalid.stderr);
    }
  }
  writeFileSync(join(cwd, 'forgotten.ts'), '');
  assert.match(boundaries().stderr, /根目录.*forgotten.ts/);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
