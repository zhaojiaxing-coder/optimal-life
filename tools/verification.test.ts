import { executeDag } from './run-tasks';
import { changedTasks, fastTasks, fullTasks } from './verification-plan';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// 目录重构之后，每个典型变更独立选取验证任务，防止全量验证掩盖漏跑。
for (const [path, expected] of [
  ['apps/magazine/sites/demo/content.ts', ['build:static', 'e2e:changed']],
  ['apps/magazine/src/reader/components/ArticleMedia.astro', ['build:static', 'build:private', 'e2e:changed']],
  ['apps/magazine/sites/private/pages/index.astro', ['build:private', 'e2e:changed']],
  ['apps/magazine/src/search/search.ts', ['test:storage', 'build:private', 'e2e:changed']],
  ['apps/magazine/src/storage/database.ts', ['test:storage', 'test:sharing', 'test:sources:rank', 'test:sources:prefs', 'e2e:changed']],
  ['apps/magazine/src/reader/lib/content.ts', ['test:storage', 'test:sharing', 'build:static', 'build:private', 'e2e:changed']],
  ['apps/magazine/src/publishing/reading-length.ts', ['test:daily', 'test:unit:edition']],
  ['apps/magazine/src/reader/components/ArticleSidebar.astro', ['build:private', 'build:static', 'e2e:changed']],
  ['apps/ai-radar/src/selection/policy.ts', ['test:ai-radar', 'typecheck:ai-radar', 'test:radar-browser']],
  ['apps/learning/src/courses/python.ts', ['check:boundaries', 'build:learning', 'test:learning:unit', 'typecheck:learning', 'test:learning:e2e']],
  ['apps/magazine/sites/curated/pages/index.astro', ['test:sharing', 'e2e:changed']],
  ['new-root-file.ts', ['check:boundaries']],
] as const) {
  const { tasks } = changedTasks([path]);
  for (const id of expected) assert.ok(tasks.some(task => task.id === id), path + ' → ' + id);
}
// .codegraph/ 为本机索引缓存，不应触发验证任务。
assert.equal(changedTasks(['.codegraph/.gitignore']).tasks.length, 0);
// learning 构建与类型检查不得与 astro:sync:learning 并发写 apps/learning/.astro/。
for (const tasks of [fullTasks(), changedTasks(['apps/learning/src/courses/python.ts']).tasks]) {
  assert.ok(!tasks.some(task => task.id === 'astro:sync:learning'));
  const tc = tasks.find(task => task.id === 'typecheck:learning');
  assert.deepEqual(tc?.after, ['build:learning']);
}
// 页面与其共享内容变动时必须覆盖对应布局，单纯构建无法发现页面行为回归。
for (const [source, spec] of [
  ['apps/magazine/src/reader/components/ArticleMedia.astro', 'private-article-layout'],
  ['apps/magazine/sites/private/pages/index.astro', 'private-home-layout'],
  ['apps/magazine/sites/private/pages/works/[slug].astro', 'private-article-layout'],
  ['apps/magazine/tests/helpers/fixtures.ts', 'private-rebuild'],
] as const) {
  const plan = changedTasks([source]);
  const e2eTask = plan.tasks.find(task => task.id === 'e2e:changed');
  assert.ok(e2eTask, source + ' 应生成 e2e:changed 任务');
  const args = e2eTask.steps[0]!.args;
  assert.ok(args.includes('apps/magazine/tests/' + spec + '.spec.ts'), source);
}

const command = { cmd: process.execPath, args: ['-e', 'process.exit(0)'] };
const task = { id: 'first', steps: [command] };
await assert.rejects(executeDag([{ ...task, after: ['missing'] }]), /missing/);
await assert.rejects(executeDag([task, task]), /first/);
await assert.rejects(executeDag([{ ...task, after: ['first'] }]), /first/);
// 倒序的多级依赖也必须在前置失败时结束，不能留下未完成的 Promise。
assert.equal(await executeDag([
  { ...task, id: 'last', after: ['second'] },
  { ...task, id: 'second', after: ['first'] },
  { ...task, steps: [{ cmd: process.execPath, args: ['-e', 'process.exit(1)'] }] },
]), 1);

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
  const dryRun = () => execFileSync(tsx, [resolve('tools/verify.ts'), '--changed', '--dry-run'], {
    cwd, encoding: 'utf8',
  });
  const radarPlan = dryRun();
  assert.match(radarPlan, /test:ai-radar: .*apps\/ai-radar\/tests\/run-tests\.ts/);
  assert.match(radarPlan, /--dir apps\/ai-radar run build/);
  assert.doesNotMatch(radarPlan, /build:private:|astro:check:|test:storage:/);

  // 仅改学习应用时执行学习应用自己的构建、类型检查与测试，不必启动杂志或日报。
  mkdirSync(join(cwd, 'apps/learning/src'), { recursive: true });
  const learningFile = join(cwd, 'apps/learning/src/index.ts');
  writeFileSync(learningFile, '');
  const learningPlan = dryRun();
  assert.match(learningPlan, /test:learning:unit: .*apps\/learning\/tests\/unit\/learning\.ts/);
  assert.match(learningPlan, /build:learning: .*apps\/learning\/astro\.config\.ts/);
  // 独立检查必须读学习站的 tsconfig。仅传 --config 会从仓库根目录检查杂志。
  assert.match(learningPlan, /typecheck:learning: astro check .*--root apps\/learning\b/);
  assert.match(learningPlan, /test:learning:e2e: .*apps\/learning\/playwright\.config\.ts.*after: .*build:learning/);
  assert.doesNotMatch(learningPlan, /build:private:|astro:check:|test:storage:/);

  // 非 ASCII 文件名必须保留原路径，移动到文档目录也不能漏掉原模块。
  const chinese = 'apps/ai-radar/日报 -> 示例.ts';
  writeFileSync(join(cwd, chinese), '');
  assert.ok(dryRun().includes(chinese));
  execFileSync('git', ['add', 'apps/ai-radar'], { cwd });
  // 临时仓库的提交不应调用开发者的全局提交钩子。
  execFileSync('git', [
    '-c', 'core.hooksPath=.git/hooks', '-c', 'user.name=test', '-c', 'user.email=test@example.com',
    'commit', '--no-gpg-sign', '-qm', 'fixture',
  ], { cwd });
  execFileSync('git', ['mv', chinese, 'README.md'], { cwd });
  assert.match(dryRun(), /test:ai-radar:/);

  writeFileSync(join(cwd, 'apps/magazine/cli/start-private.ts'), '');
  const plan = dryRun();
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
    [radarFile, "import type { StoredWork } from '@server/library/work-queries'", "export * from '../magazine/sites/curated/data'", "import 'tools/verify'", "import type { LearningCourse } from '@optimal-life/learning/src/courses/types'"],
    [learningFile, "import type { StoredWork } from '@server/library/work-queries'", "import '@private/db'", "import '@optimal-life/ai-radar'", "import 'tools/verify'", "import { readFileSync } from 'node:fs'", "import '../bin/serve'", "import '../tests/unit/learning'"],
    [magazineFile, "await import('../../../ai-radar/index')", "import type { Edition } from '@optimal-life/ai-radar'", "import type { LearningCourse } from '@optimal-life/learning'", "await import('../../../learning/src/index')", "import 'tools/verify'", "import '@curated/content'"],
    [curatedFile, "import { work } from '@server/library/work-queries'", "export { work } from '../../src/library/work-queries'", "await import('apps/magazine/src/library/work-queries')", "import '@private/db'"],
    [readerFile, "import 'fs/promises'", "import 'astro:content'", "import { readFileSync } from 'node:fs'", "import '@private/db'", "import '@demo/content/issues/issue-01.json'"],
    [serverFile, "import '@private/db'", "import '@curated/content'"],
  ] as const;
  for (const [file, ...statements] of blocked) {
    const code = statements.join(';\n');
    writeFileSync(file, file === curatedFile ? '---\n' + code + '\n---\n' : code);
  }
  writeFileSync(join(cwd, 'apps/magazine/sites/private/inline.astro'),
    '<script>await import(`@server/storage/database`)</script>');
  const invalid = boundaries();
  assert.match(invalid.stderr, /inline\.astro: "@server\/storage\/database"/);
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
