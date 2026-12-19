import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

type Mode = 'full' | 'fast' | 'changed';

interface CommandStep {
  cmd: string;
  args: string[];
}

interface Task {
  id: string;
  steps: CommandStep[];
  after?: string[];
}

interface TaskResult {
  id: string;
  code: number;
  durationMs: number;
  output: string;
}

const pnpm = (...args: string[]): CommandStep => ({ cmd: 'pnpm', args });

const UNIT_TASKS: Task[] = [
  { id: 'test:verification', steps: [pnpm('exec', 'tsx', 'tests/unit/verification.ts')] },
  { id: 'test:schema', steps: [pnpm('exec', 'tsx', 'scripts/test-content-schema.ts')] },
  { id: 'test:storage', steps: [pnpm('exec', 'tsx', 'scripts/test-storage.ts')] },
  { id: 'test:sources:fetch', steps: [pnpm('exec', 'tsx', 'scripts/test-sources.ts')] },
  { id: 'test:sources:rank', steps: [pnpm('exec', 'tsx', 'scripts/test-ranking.ts')] },
  { id: 'test:sources:prefs', steps: [pnpm('exec', 'tsx', 'scripts/test-preferences.ts')] },
  { id: 'test:daily', steps: [pnpm('exec', 'tsx', 'scripts/test-daily.ts')] },
  { id: 'test:sharing', steps: [pnpm('exec', 'tsx', 'scripts/test-sharing.ts')] },
  { id: 'test:unit:edition', steps: [pnpm('exec', 'tsx', 'tests/unit/private-edition.ts')] },
  { id: 'test:unit:revision', steps: [pnpm('exec', 'tsx', 'tests/unit/private-revision.ts')] },
  { id: 'test:unit:library', steps: [pnpm('exec', 'tsx', 'tests/unit/private-library.ts')] },
];

const GLOBAL_TRIGGERS = [
  /^package\.json$/,
  /^pnpm-lock\.yaml$/,
  /^tsconfig\.json$/,
  /^astro(?:\.[^/]+)?\.config\.ts$/,
  /^scripts\/tsconfig-aliases\.ts$/,
  /^playwright\.config\.ts$/,
  /^src\/lib\/schemas\.ts$/,
  /^src\/lib\/theme-colors\.ts$/,
  /^src\/layouts\//,
  /^src\/styles\//,
  /^src\/components\/PersonalTopBar\.astro$/,
  /^src\/components\/ReadingPreferences\.astro$/,
  /^scripts\/verify\.ts$/,
];

const IGNORED_CHANGES = [
  /^\.workbuddy\//,
  /^\.idea\//,
  /^verification\//,
  /^docs\//,
  /^README\.md$/,
  /^DEVELOPMENT\.md$/,
  /^LICENSE$/,
  /^\.gitignore$/,
];

function parseArgs(argv: string[]): { mode: Mode; dryRun: boolean } {
  let mode: Mode = 'full';
  let dryRun = false;
  for (const arg of argv) {
    if (arg === '--') continue;
    if (arg === '--full') mode = 'full';
    else if (arg === '--fast') mode = 'fast';
    else if (arg === '--changed') mode = 'changed';
    else if (arg === '--dry-run') dryRun = true;
    else if (arg === '--help' || arg === '-h') {
      console.log('用法: tsx scripts/verify.ts [--full | --fast | --changed] [--dry-run]');
      process.exit(0);
    } else {
      console.error(`未知参数: ${arg}`);
      process.exit(2);
    }
  }
  return { mode, dryRun };
}

function fullTasks(): Task[] {
  return [
    {
      id: 'check:boundaries',
      steps: [pnpm('exec', 'tsx', 'scripts/check-boundaries.ts')],
    },
    {
      id: 'build:static',
      steps: [pnpm('run', 'validate:content'), pnpm('exec', 'astro', 'build')],
    },
    {
      id: 'build:private',
      steps: [pnpm('exec', 'astro', 'build', '--config', 'astro.private.config.ts')],
    },
    ...UNIT_TASKS,
    {
      id: 'astro:check',
      steps: [pnpm('exec', 'astro', 'check')],
      after: ['build:static', 'build:private'],
    },
    {
      id: 'tsc',
      steps: [pnpm('exec', 'tsc', '--noEmit')],
      after: ['build:static', 'build:private'],
    },
    {
      id: 'e2e',
      steps: [pnpm('exec', 'playwright', 'test')],
      after: ['build:static', 'build:private'],
    },
  ];
}

function fastTasks(): Task[] {
  return [
    { id: 'check:boundaries', steps: [pnpm('exec', 'tsx', 'scripts/check-boundaries.ts')] },
    { id: 'astro:sync', steps: [pnpm('exec', 'astro', 'sync')] },
    { id: 'validate:content', steps: [pnpm('run', 'validate:content')] },
    ...UNIT_TASKS,
    { id: 'astro:check', steps: [pnpm('exec', 'astro', 'check')], after: ['astro:sync'] },
    { id: 'tsc', steps: [pnpm('exec', 'tsc', '--noEmit')], after: ['astro:sync'] },
  ];
}

function collectChangedFiles(): string[] {
  const files = new Set<string>();
  const status = spawnSync('git', ['status', '--porcelain', '-uall'], { encoding: 'utf8' });
  if (status.status === 0) {
    for (const line of status.stdout.split('\n')) {
      if (!line.trim()) continue;
      let file = line.slice(3).trim();
      const arrow = file.indexOf(' -> ');
      if (arrow !== -1) file = file.slice(arrow + 4);
      file = file.replace(/^"|"$/g, '');
      if (file) files.add(file);
    }
  }
  const diff = spawnSync('git', ['diff', '--name-only', 'HEAD'], { encoding: 'utf8' });
  if (diff.status === 0) {
    for (const line of diff.stdout.split('\n')) {
      const file = line.trim();
      if (file) files.add(file);
    }
  }
  return [...files].filter((file) => {
    if (IGNORED_CHANGES.some((re) => re.test(file))) return false;
    if (file.endsWith('.md') && !file.startsWith('src/content/')) return false;
    return true;
  });
}

function changedTasks(): { tasks: Task[]; files: string[]; escalatedBy?: string } {
  const files = collectChangedFiles();
  if (files.length === 0) {
    return { tasks: [], files };
  }

  for (const file of files) {
    if (GLOBAL_TRIGGERS.some((re) => re.test(file))) {
      return { tasks: fullTasks(), files, escalatedBy: file };
    }
  }

  const unitIds = new Set<string>();
  const specs = new Set<string>();
  let needBoundaryCheck = false;
  let needValidateContent = false;
  let needBuildStatic = false;
  let needBuildPrivate = false;
  let needTypecheck = false;

  for (const file of files) {
    if (/\.(?:ts|tsx|astro|mjs|mts|js|jsx|cjs|cts|css)$/.test(file)) {
      needBoundaryCheck = true;
    }
    if (/\.(?:ts|tsx|astro|mjs|mts|js)$/.test(file)) {
      needTypecheck = true;
    }

    if (file === 'scripts/check-boundaries.ts' || file === 'tests/unit/verification.ts') {
      unitIds.add('test:verification');
    } else if (file === 'scripts/start-private.ts') {
      needBuildPrivate = true;
      specs.add('tests/private-rebuild.spec.ts');
    } else if (
      file.startsWith('src/content/') ||
      file === 'scripts/validate-content.ts' ||
      file === 'scripts/test-content-schema.ts'
    ) {
      needValidateContent = true;
      unitIds.add('test:schema');
      needBuildStatic = true;
      specs.add('tests/p0-acceptance.spec.ts');
    } else if (
      file === 'server/storage/database.ts' ||
      file === 'server/storage/import.ts' ||
      file === 'server/storage/read.ts' ||
      file === 'server/storage/archive.ts' ||
      file === 'scripts/library.ts' ||
      file === 'scripts/test-storage.ts'
    ) {
      unitIds.add('test:storage');
      unitIds.add('test:unit:edition');
      unitIds.add('test:unit:revision');
      unitIds.add('test:unit:library');
      needBuildPrivate = true;
      specs.add('tests/private.spec.ts');
      specs.add('tests/private-library.spec.ts');
      unitIds.add('test:daily');
    } else if (
      file === 'server/storage/daily.ts' ||
      file === 'server/storage/reading.ts' ||
      file.startsWith('server/editorial/') ||
      file === 'scripts/daily.ts' ||
      file === 'scripts/test-daily.ts'
    ) {
      unitIds.add('test:daily');
      unitIds.add('test:unit:edition');
      unitIds.add('test:unit:revision');
      unitIds.add('test:unit:library');
    } else if (
      file === 'server/storage/sharing.ts' ||
      file.startsWith('server/shared/') ||
      file.startsWith('scripts/shared/') ||
      file.startsWith('shared/') ||
      file === 'private/pages/share.ts' ||
      file === 'private/ShareTools.astro' ||
      file === 'scripts/test-sharing.ts'
    ) {
      unitIds.add('test:sharing');
      needBuildPrivate = true;
      specs.add('tests/sharing.spec.ts');
    } else if (
      file.startsWith('server/sources/') ||
      file.startsWith('scripts/sources/') ||
      file === 'private/pages/shelf.ts' ||
      file.startsWith('private/static/feedback.') ||
      file === 'scripts/test-sources.ts' ||
      file === 'scripts/test-ranking.ts' ||
      file === 'scripts/test-preferences.ts'
    ) {
      unitIds.add('test:sources:fetch');
      unitIds.add('test:sources:rank');
      unitIds.add('test:sources:prefs');
      unitIds.add('test:unit:library');
      needBuildPrivate = true;
      specs.add('tests/ranking.spec.ts');
      specs.add('tests/preferences.spec.ts');
    } else if (file === 'src/lib/api-contracts.ts') {
      unitIds.add('test:sharing');
      needBuildPrivate = true;
      specs.add('tests/private.spec.ts');
      specs.add('tests/sharing.spec.ts');
      specs.add('tests/preferences.spec.ts');
    } else if (
      file === 'private/pages/library.astro' ||
      file === 'private/catalog-query.ts' ||
      file === 'private/library-page.css' ||
      file === 'tests/private-library.spec.ts'
    ) {
      unitIds.add('test:unit:library');
      needBuildPrivate = true;
      specs.add('tests/private-library.spec.ts');
    } else if (file === 'server/storage/edition.ts' || file === 'tests/private-edition.spec.ts') {
      unitIds.add('test:daily');
      unitIds.add('test:storage');
      unitIds.add('test:unit:edition');
      needBuildPrivate = true;
      specs.add('tests/private-edition.spec.ts');
    } else if (file === 'private/revision.ts' || file === 'tests/private-revision.spec.ts') {
      unitIds.add('test:unit:revision');
      needBuildPrivate = true;
      specs.add('tests/private-revision.spec.ts');
    } else if (file === 'tests/unit/private-edition.ts') {
      unitIds.add('test:unit:edition');
    } else if (file === 'tests/unit/private-revision.ts') {
      unitIds.add('test:unit:revision');
    } else if (file === 'tests/unit/private-library.ts') {
      unitIds.add('test:unit:library');
    } else if (file === 'private/pages-common.css') {
      unitIds.add('test:sharing');
      needBuildPrivate = true;
      specs.add('tests/private.spec.ts');
      specs.add('tests/sharing.spec.ts');
    } else if (file.startsWith('private/')) {
      needBuildPrivate = true;
      specs.add('tests/private.spec.ts');
    } else if (
      file === 'src/components/IssueView.astro' ||
      file === 'tests/private-home-layout.spec.ts'
    ) {
      needBuildStatic = true;
      needBuildPrivate = true;
      specs.add('tests/private-home-layout.spec.ts');
      specs.add('tests/p0-acceptance.spec.ts');
    } else if (
      file === 'src/components/ReadingView.astro' ||
      file === 'tests/private-article-layout.spec.ts'
    ) {
      needBuildStatic = true;
      needBuildPrivate = true;
      specs.add('tests/private-article-layout.spec.ts');
      specs.add('tests/p0-acceptance.spec.ts');
    } else if (file === 'src/lib/content.ts') {
      needValidateContent = true;
      unitIds.add('test:storage');
      unitIds.add('test:unit:edition');
      unitIds.add('test:unit:revision');
      needBuildStatic = true;
      needBuildPrivate = true;
      specs.add('tests/p0-acceptance.spec.ts');
      specs.add('tests/private.spec.ts');
    } else if (file === 'src/lib/demo.ts' || file.startsWith('src/pages/')) {
      needBuildStatic = true;
      specs.add('tests/p0-acceptance.spec.ts');
    } else if (file.startsWith('src/components/')) {
      needBuildStatic = true;
      needBuildPrivate = true;
      specs.add('tests/p0-acceptance.spec.ts');
    } else if (file.startsWith('tests/helpers/')) {
      unitIds.add('test:unit:edition');
      unitIds.add('test:unit:revision');
      unitIds.add('test:unit:library');
      needBuildStatic = true;
      needBuildPrivate = true;
      for (const spec of [
        'tests/private.spec.ts',
        'tests/private-home-layout.spec.ts',
        'tests/private-article-layout.spec.ts',
        'tests/private-edition.spec.ts',
        'tests/private-library.spec.ts',
        'tests/private-revision.spec.ts',
      ]) {
        specs.add(spec);
      }
    } else if (file.startsWith('tests/') && file.endsWith('.spec.ts')) {
      if (file === 'tests/p0-acceptance.spec.ts' || file === 'tests/sharing.spec.ts') {
        needBuildStatic = true;
      }
      if (file !== 'tests/p0-acceptance.spec.ts' && file !== 'tests/ranking.spec.ts') {
        needBuildPrivate = true;
      }
      specs.add(file);
    } else {
      // Fallback for unmapped source files: run all unit tests + typecheck.
      for (const task of UNIT_TASKS) unitIds.add(task.id);
      needTypecheck = true;
    }
  }

  // Playwright webServer in playwright.config.ts always serves dist/.
  if (specs.size > 0 && !needBuildStatic && !existsSync('dist/index.html')) {
    needBuildStatic = true;
  }

  const tasks: Task[] = [];
  if (needBoundaryCheck) {
    tasks.push({ id: 'check:boundaries', steps: [pnpm('exec', 'tsx', 'scripts/check-boundaries.ts')] });
  }
  for (const unit of UNIT_TASKS) {
    if (unitIds.has(unit.id)) tasks.push(unit);
  }

  if (needBuildStatic) {
    tasks.push({
      id: 'build:static',
      steps: [pnpm('run', 'validate:content'), pnpm('exec', 'astro', 'build')],
    });
  } else if (needValidateContent) {
    tasks.push({ id: 'validate:content', steps: [pnpm('run', 'validate:content')] });
  }

  if (needBuildPrivate) {
    tasks.push({
      id: 'build:private',
      steps: [pnpm('exec', 'astro', 'build', '--config', 'astro.private.config.ts')],
    });
  }

  if (needTypecheck) {
    const syncDeps: string[] = [];
    if (needBuildStatic) syncDeps.push('build:static');
    if (needBuildPrivate) syncDeps.push('build:private');
    if (!needBuildStatic) {
      tasks.push({ id: 'astro:sync', steps: [pnpm('exec', 'astro', 'sync')] });
      syncDeps.push('astro:sync');
    }
    tasks.push({ id: 'astro:check', steps: [pnpm('exec', 'astro', 'check')], after: syncDeps });
    tasks.push({ id: 'tsc', steps: [pnpm('exec', 'tsc', '--noEmit')], after: syncDeps });
  }

  if (specs.size > 0) {
    const e2eDeps: string[] = [];
    if (needBuildStatic) e2eDeps.push('build:static');
    if (needBuildPrivate) e2eDeps.push('build:private');
    const sortedSpecs = [...specs].sort();
    tasks.push({
      id: 'e2e:changed',
      steps: [pnpm('exec', 'playwright', 'test', ...sortedSpecs)],
      after: e2eDeps.length ? e2eDeps : undefined,
    });
  }

  return { tasks, files };
}

function runStep(step: CommandStep): Promise<{ code: number; output: string }> {
  return new Promise((resolve) => {
    const child = spawn(step.cmd, step.args, {
      shell: false,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const chunks: string[] = [];
    child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk.toString('utf8')));
    child.stderr.on('data', (chunk: Buffer) => chunks.push(chunk.toString('utf8')));
    child.on('error', (err) => {
      chunks.push(err.message);
      resolve({ code: 1, output: chunks.join('') });
    });
    child.on('close', (code) => {
      resolve({ code: code ?? 1, output: chunks.join('') });
    });
  });
}

async function runTask(task: Task): Promise<TaskResult> {
  const started = Date.now();
  const outputs: string[] = [];
  for (const step of task.steps) {
    const res = await runStep(step);
    if (res.output) outputs.push(res.output);
    if (res.code !== 0) {
      return {
        id: task.id,
        code: res.code,
        durationMs: Date.now() - started,
        output: outputs.join(''),
      };
    }
  }
  return {
    id: task.id,
    code: 0,
    durationMs: Date.now() - started,
    output: outputs.join(''),
  };
}

async function executeDag(tasks: Task[]): Promise<number> {
  const totalStart = Date.now();
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const done = new Map<string, TaskResult>();
  const running = new Set<string>();
  const results: TaskResult[] = [];

  await new Promise<void>((resolveAll) => {
    const launchReady = () => {
      if (done.size === tasks.length) {
        resolveAll();
        return;
      }
      for (const task of tasks) {
        if (done.has(task.id) || running.has(task.id)) continue;
        const deps = (task.after ?? []).filter((d) => byId.has(d));
        if (!deps.every((d) => done.has(d))) continue;

        const failedDep = deps.find((d) => done.get(d)?.code !== 0);
        if (failedDep) {
          const skipped: TaskResult = {
            id: task.id,
            code: -1,
            durationMs: 0,
            output: `因前置任务 ${failedDep} 失败而跳过`,
          };
          done.set(task.id, skipped);
          results.push(skipped);
          console.log(`  - ${task.id} (skipped)`);
          continue;
        }

        running.add(task.id);
        console.log(`  ▶ ${task.id}`);
        void runTask(task).then((res) => {
          running.delete(task.id);
          done.set(task.id, res);
          results.push(res);
          const sec = (res.durationMs / 1000).toFixed(2);
          console.log(`  ${res.code === 0 ? '✓' : '✗'} ${task.id} (${sec}s)`);
          launchReady();
        });
      }
      if (done.size === tasks.length) resolveAll();
    };
    launchReady();
  });

  const totalSec = ((Date.now() - totalStart) / 1000).toFixed(2);
  console.log('\n验证汇总：');
  for (const res of results) {
    const status = res.code === 0 ? 'PASS' : res.code === -1 ? 'SKIP' : `FAIL(${res.code})`;
    const sec = (res.durationMs / 1000).toFixed(2) + 's';
    console.log(`  ${status.padEnd(8)} ${res.id.padEnd(20)} ${sec}`);
  }
  console.log(`总耗时：${totalSec}s`);

  const failures = results.filter((r) => r.code > 0);
  if (failures.length > 0) {
    console.log('\n失败详情：');
    for (const fail of failures) {
      console.log(`\n--- ${fail.id} (exit ${fail.code}) ---`);
      console.log(fail.output.trimEnd());
    }
    return 1;
  }
  return 0;
}

const { mode, dryRun } = parseArgs(process.argv.slice(2));

let tasks: Task[];
if (mode === 'full') {
  console.log('运行模式：全量并行验证 (--full)');
  tasks = fullTasks();
} else if (mode === 'fast') {
  console.log('运行模式：快速开发/TDD 验证 (--fast)');
  tasks = fastTasks();
} else {
  const plan = changedTasks();
  if (plan.files.length === 0) {
    console.log('运行模式：增量变更验证 (--changed)\n无代码变更需要验证。');
    process.exit(0);
  }
  console.log(`运行模式：增量变更验证 (--changed)，命中 ${plan.files.length} 个变更文件：`);
  for (const file of plan.files) console.log(`  · ${file}`);
  if (plan.escalatedBy) {
    console.log(`命中全局基础文件 (${plan.escalatedBy})，自动升级为全量并行验证。`);
  }
  tasks = plan.tasks;
}

if (dryRun) {
  console.log('\n计划任务（--dry-run）：');
  for (const task of tasks) {
    const deps = task.after?.length ? ` [after: ${task.after.join(', ')}]` : '';
    const cmdText = task.steps.map((s) => [s.cmd, ...s.args].join(' ')).join(' && ');
    console.log(`  · ${task.id}: ${cmdText}${deps}`);
  }
  process.exit(0);
}

process.exit(await executeDag(tasks));
