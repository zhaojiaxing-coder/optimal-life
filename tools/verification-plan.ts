import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

export interface CommandStep {
  cmd: string;
  args: string[];
}

export interface Task {
  id: string;
  steps: CommandStep[];
  after?: string[];
}

// pnpm run 已将仓库的本地二进制目录加入 PATH，直接执行可省去重复启动 pnpm。
const run = (cmd: string, ...args: string[]): CommandStep => ({ cmd, args });
const radarBrowser: Task = {
  id: 'test:radar-browser',
  steps: [run('tsx', 'tools/radar-browser.test.mjs')],
  after: ['build:ai-radar'],
};
const learningE2e: Task = {
  id: 'test:learning:e2e',
  steps: [run('playwright', 'test', '--config', 'apps/learning/playwright.config.ts')],
  after: ['build:learning'],
};

const UNIT_TASKS: Task[] = [
  { id: 'test:verification', steps: [run('tsx', 'tools/verification.test.ts')] },
  { id: 'build:ai-radar', steps: [run('pnpm', '--dir', 'apps/ai-radar', 'run', 'build')] },
  { id: 'typecheck:ai-radar', steps: [run('tsc', '--noEmit', '-p', 'apps/ai-radar/tsconfig.tests.json')] },
  { id: 'test:ai-radar', steps: [run('tsx', 'apps/ai-radar/tests/run-tests.ts')] },
  { id: 'test:schema', steps: [run('tsx', 'apps/magazine/cli/test-content-schema.ts')] },
  { id: 'test:storage', steps: [run('tsx', 'apps/magazine/cli/test-storage.ts')] },
  { id: 'test:sources:fetch', steps: [run('tsx', 'apps/magazine/cli/test-sources.ts')] },
  { id: 'test:sources:rank', steps: [run('tsx', 'apps/magazine/cli/test-ranking.ts')] },
  { id: 'test:sources:prefs', steps: [run('tsx', 'apps/magazine/cli/test-preferences.ts')] },
  { id: 'test:daily', steps: [run('tsx', 'apps/magazine/cli/test-daily.ts')] },
  { id: 'test:sharing', steps: [run('tsx', 'apps/magazine/cli/test-sharing.ts')] },
  { id: 'test:unit:edition', steps: [run('tsx', 'apps/magazine/tests/unit/private-edition.ts')] },
  { id: 'test:unit:revision', steps: [run('tsx', 'apps/magazine/tests/unit/private-revision.ts')] },
  { id: 'test:unit:library', steps: [run('tsx', 'apps/magazine/tests/unit/private-library.ts')] },
  { id: 'test:unit:tips', steps: [run('tsx', 'apps/magazine/tests/unit/private-tips.ts')] },
  { id: 'build:learning', steps: [run('astro', 'build', '--config', 'apps/learning/astro.config.ts')] },
  { id: 'test:learning:unit', steps: [run('tsx', 'apps/learning/tests/unit/learning.ts')] },
  { id: 'astro:sync:learning', steps: [run('astro', 'sync', '--config', 'apps/learning/astro.config.ts')] },
  {
    id: 'typecheck:learning',
    steps: [
      run('astro', 'check', '--noSync', '--root', 'apps/learning'),
      run('tsc', '--noEmit', '-p', 'apps/learning/tsconfig.json'),
    ],
    after: ['astro:sync:learning'],
  },
];

const GLOBAL_TRIGGERS = [
  /^package\.json$/,
  /^pnpm-lock\.yaml$/,
  /^tsconfig\.json$/,
  /^apps\/magazine\/sites\/demo\/(public\/|content\.config\.ts$)/,
  /^apps\/magazine\/astro(?:\.[^/]+)?\.config\.ts$/,
  /^apps\/magazine\/cli\/tsconfig-aliases\.ts$/,
  /^apps\/magazine\/playwright\.config\.ts$/,
  /^apps\/magazine\/src\/reader\/lib\/schemas\.ts$/,
  /^apps\/magazine\/src\/reader\/lib\/theme-colors\.ts$/,
  /^apps\/magazine\/src\/reader\/layouts\//,
  /^apps\/magazine\/src\/reader\/styles\//,
  /^apps\/magazine\/src\/reader\/components\/PersonalTopBar\.astro$/,
  /^apps\/magazine\/src\/reader\/components\/ReadingPreferences\.astro$/,
  /^tools\/(verify|verification-plan|run-tasks)\.ts$/,
];

const IGNORED_CHANGES = [
  /^\.workbuddy\//,
  /^\.idea\//,
  /^\.codegraph\//,
  /^verification\//,
  /^docs\//,
  /^README\.md$/,
  /^AGENTS\.md$/,
  /^LICENSE$/,
  /^\.gitignore$/,
];

const LEARNING_TYPECHECK_STEPS: CommandStep[] = [
  run('astro', 'check', '--noSync', '--root', 'apps/learning'),
  run('tsc', '--noEmit', '-p', 'apps/learning/tsconfig.json'),
];

function learningTypecheckAfter(dep: string): Task {
  return {
    id: 'typecheck:learning',
    steps: LEARNING_TYPECHECK_STEPS,
    after: [dep],
  };
}

export function fullTasks(): Task[] {
  return [
    {
      id: 'check:boundaries',
      steps: [run('tsx', 'tools/check-boundaries.ts')],
    },
    {
      id: 'build:static',
      steps: [run('tsx', 'apps/magazine/cli/validate-content.ts'), run('astro', 'build', '--config', 'apps/magazine/astro.config.ts')],
    },
    {
      id: 'build:private',
      steps: [run('astro', 'build', '--config', 'apps/magazine/astro.private.config.ts')],
    },
    ...UNIT_TASKS.filter(task => task.id !== 'astro:sync:learning' && task.id !== 'typecheck:learning'),
    // build:learning 已会生成 apps/learning/.astro/，避免与 astro:sync:learning 并发写同一目录。
    learningTypecheckAfter('build:learning'),
    radarBrowser,
    learningE2e,
    {
      id: 'astro:check',
      steps: [run('astro', 'check', '--noSync', '--config', 'apps/magazine/astro.config.ts')],
      after: ['build:static', 'build:private'],
    },
    {
      id: 'tsc',
      steps: [run('tsc', '--noEmit')],
      after: ['build:static', 'build:private'],
    },
    {
      id: 'e2e',
      steps: [run('playwright', 'test', '--config', 'apps/magazine/playwright.config.ts')],
      after: ['build:static', 'build:private'],
    },
  ];
}

export function fastTasks(): Task[] {
  return [
    { id: 'check:boundaries', steps: [run('tsx', 'tools/check-boundaries.ts')] },
    { id: 'validate:content', steps: [run('tsx', 'apps/magazine/cli/validate-content.ts')] },
    ...UNIT_TASKS.filter(task => task.id !== 'build:ai-radar' && task.id !== 'build:learning'),
    { id: 'astro:sync', steps: [run('astro', 'sync', '--config', 'apps/magazine/astro.config.ts')] },
    { id: 'astro:check', steps: [run('astro', 'check', '--noSync', '--config', 'apps/magazine/astro.config.ts')], after: ['astro:sync'] },
    { id: 'tsc', steps: [run('tsc', '--noEmit')], after: ['astro:sync'] },
  ];
}

function filterChangedFiles(files: string[]): string[] {
  return files.filter((file) => {
    if (IGNORED_CHANGES.some((re) => re.test(file))) return false;
    if (file.endsWith('.md') && !file.startsWith('apps/magazine/sites/demo/content/')) return false;
    return true;
  });
}

function collectChangedFiles(): string[] {
  // 保留中文、空格和换行。重命名按删除和新增处理，两侧模块都参与选测。
  const status = spawnSync('git', ['status', '--porcelain=v1', '-z', '--no-renames', '-uall'], { encoding: 'utf8' });
  if (status.error) throw status.error;
  if (status.status !== 0) throw new Error(status.stderr || '无法读取 Git 工作区');
  const files = status.stdout.split('\0').filter(Boolean).map(record => record.slice(3));
  return filterChangedFiles(files);
}

export function changedTasks(rawFiles = collectChangedFiles()): { tasks: Task[]; files: string[]; escalatedBy?: string } {
  const files = filterChangedFiles(rawFiles);
  if (files.length === 0) {
    return { tasks: [], files };
  }

  for (const file of files) {
    if (!file.includes('/') || GLOBAL_TRIGGERS.some((re) => re.test(file))) {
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
    if (file.startsWith('apps/ai-radar/') || file === 'tools/radar-browser.test.mjs') {
      needBoundaryCheck = true;
      unitIds.add('build:ai-radar');
      unitIds.add('test:ai-radar');
      unitIds.add('typecheck:ai-radar');
      continue;
    }
    if (file.startsWith('apps/learning/')) {
      needBoundaryCheck = true;
      unitIds.add('build:learning');
      unitIds.add('test:learning:unit');
      unitIds.add('typecheck:learning');
      continue;
    }
    if (/\.(?:ts|tsx|astro|mjs|mts|js|jsx|cjs|cts|css)$/.test(file)) {
      needBoundaryCheck = true;
    }
    if (/\.(?:ts|tsx|astro|mjs|mts|js)$/.test(file)) {
      needTypecheck = true;
    }

    if (file === 'tools/check-boundaries.ts' || file === 'tools/verification.test.ts') {
      unitIds.add('test:verification');
    } else if (file === 'apps/magazine/cli/start-private.ts') {
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/private-rebuild.spec.ts');
    } else if (
      file.startsWith('apps/magazine/sites/demo/content/') ||
      file === 'apps/magazine/cli/validate-content.ts' ||
      file === 'apps/magazine/cli/test-content-schema.ts'
    ) {
      needValidateContent = true;
      unitIds.add('test:schema');
      needBuildStatic = true;
      specs.add('apps/magazine/tests/sample-issue.spec.ts');
    } else if (
      file === 'apps/magazine/src/storage/database.ts' ||
      file === 'apps/magazine/src/storage/import.ts' ||
      file.startsWith('apps/magazine/src/library/') ||
      file.startsWith('apps/magazine/src/search/') ||
      file === 'apps/magazine/src/storage/archive.ts' ||
      file === 'apps/magazine/cli/library.ts' ||
      file === 'apps/magazine/cli/test-storage.ts'
    ) {
      unitIds.add('test:storage');
      unitIds.add('test:unit:edition');
      unitIds.add('test:unit:revision');
      unitIds.add('test:unit:library');
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/cross-session-reading.spec.ts');
      specs.add('apps/magazine/tests/private-library.spec.ts');
      unitIds.add('test:daily');
      if (file === 'apps/magazine/src/storage/database.ts') {
        unitIds.add('test:sharing');
        unitIds.add('test:sources:rank');
        unitIds.add('test:sources:prefs');
        specs.add('apps/magazine/tests/sharing.spec.ts');
      }
    } else if (
      file === 'apps/magazine/src/publishing/daily.ts' ||
      file === 'apps/magazine/src/publishing/reading-length.ts' ||
      file.startsWith('apps/magazine/src/editorial/') ||
      file === 'apps/magazine/cli/daily.ts' ||
      file === 'apps/magazine/cli/test-daily.ts'
    ) {
      unitIds.add('test:daily');
      unitIds.add('test:unit:edition');
      unitIds.add('test:unit:revision');
      unitIds.add('test:unit:library');
    } else if (
      file === 'apps/magazine/src/storage/sharing.ts' ||
      file.startsWith('apps/magazine/src/shared/') ||
      file.startsWith('apps/magazine/cli/shared/') ||
      file.startsWith('apps/magazine/sites/curated/') ||
      file === 'apps/magazine/sites/private/pages/share.ts' ||
      file === 'apps/magazine/sites/private/ShareTools.astro' ||
      file === 'apps/magazine/cli/test-sharing.ts'
    ) {
      unitIds.add('test:sharing');
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/sharing.spec.ts');
    } else if (
      file.startsWith('apps/magazine/src/sources/') ||
      file.startsWith('apps/magazine/cli/sources/') ||
      file === 'apps/magazine/sites/private/pages/shelf.ts' ||
      file.startsWith('apps/magazine/sites/private/static/feedback.') ||
      file === 'apps/magazine/cli/test-sources.ts' ||
      file === 'apps/magazine/cli/test-ranking.ts' ||
      file === 'apps/magazine/cli/test-preferences.ts'
    ) {
      unitIds.add('test:sources:fetch');
      unitIds.add('test:sources:rank');
      unitIds.add('test:sources:prefs');
      unitIds.add('test:unit:library');
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/ranking.spec.ts');
      specs.add('apps/magazine/tests/preferences.spec.ts');
    } else if (file === 'apps/magazine/src/reader/lib/api-contracts.ts') {
      unitIds.add('test:sharing');
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/cross-session-reading.spec.ts');
      specs.add('apps/magazine/tests/sharing.spec.ts');
      specs.add('apps/magazine/tests/preferences.spec.ts');
    } else if (
      file === 'apps/magazine/sites/private/pages/library.astro' ||
      file === 'apps/magazine/sites/private/catalog-query.ts' ||
      file === 'apps/magazine/sites/private/library-page.css' ||
      file === 'apps/magazine/tests/private-library.spec.ts'
    ) {
      unitIds.add('test:unit:library');
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/private-library.spec.ts');
    } else if (file === 'apps/magazine/src/publishing/edition.ts' || file === 'apps/magazine/tests/private-edition.spec.ts') {
      unitIds.add('test:daily');
      unitIds.add('test:storage');
      unitIds.add('test:unit:edition');
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/private-edition.spec.ts');
    } else if (file === 'apps/magazine/sites/private/revision.ts' || file === 'apps/magazine/tests/private-revision.spec.ts') {
      unitIds.add('test:unit:revision');
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/private-revision.spec.ts');
    } else if (file === 'apps/magazine/tests/unit/private-edition.ts') {
      unitIds.add('test:unit:edition');
    } else if (file === 'apps/magazine/tests/unit/private-revision.ts') {
      unitIds.add('test:unit:revision');
    } else if (file === 'apps/magazine/tests/unit/private-library.ts') {
      unitIds.add('test:unit:library');
    } else if (file.startsWith('apps/magazine/sites/private/')) {
      if (file === 'apps/magazine/sites/private/pages/index.astro' ||
          file.startsWith('apps/magazine/sites/private/pages/issues/')) {
        specs.add('apps/magazine/tests/private-home-layout.spec.ts');
      }
      if (file.startsWith('apps/magazine/sites/private/pages/works/')) {
        specs.add('apps/magazine/tests/private-article-layout.spec.ts');
      }
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/cross-session-reading.spec.ts');
    } else if (
      file === 'apps/magazine/src/reader/components/IssueView.astro' ||
      file === 'apps/magazine/tests/private-home-layout.spec.ts'
    ) {
      needBuildStatic = true;
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/private-home-layout.spec.ts');
      specs.add('apps/magazine/tests/sample-issue.spec.ts');
    } else if (
      file === 'apps/magazine/src/reader/components/ReadingView.astro' ||
      file === 'apps/magazine/src/reader/components/ReadingProgress.astro' ||
      file === 'apps/magazine/src/reader/components/ArticleSidebar.astro' ||
      file === 'apps/magazine/src/reader/components/ArticleMedia.astro' ||
      file === 'apps/magazine/tests/private-article-layout.spec.ts'
    ) {
      needBuildStatic = true;
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/private-article-layout.spec.ts');
      specs.add('apps/magazine/tests/sample-issue.spec.ts');
    } else if (file === 'apps/magazine/src/reader/lib/content.ts') {
      needValidateContent = true;
      unitIds.add('test:storage');
      unitIds.add('test:sharing');
      unitIds.add('test:unit:edition');
      unitIds.add('test:unit:revision');
      needBuildStatic = true;
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/sample-issue.spec.ts');
      specs.add('apps/magazine/tests/cross-session-reading.spec.ts');
      specs.add('apps/magazine/tests/sharing.spec.ts');
    } else if (file === 'apps/magazine/sites/demo/content.ts' || file.startsWith('apps/magazine/sites/demo/pages/')) {
      needBuildStatic = true;
      specs.add('apps/magazine/tests/sample-issue.spec.ts');
    } else if (file.startsWith('apps/magazine/src/reader/components/')) {
      needBuildStatic = true;
      needBuildPrivate = true;
      specs.add('apps/magazine/tests/sample-issue.spec.ts');
    } else if (file.startsWith('apps/magazine/tests/helpers/')) {
      unitIds.add('test:unit:edition');
      unitIds.add('test:unit:revision');
      unitIds.add('test:unit:library');
      needBuildStatic = true;
      needBuildPrivate = true;
      if (file === 'apps/magazine/tests/helpers/fixtures.ts') {
        specs.add('apps/magazine/tests/private-rebuild.spec.ts');
      }
      for (const spec of [
        'apps/magazine/tests/cross-session-reading.spec.ts',
        'apps/magazine/tests/private-home-layout.spec.ts',
        'apps/magazine/tests/private-article-layout.spec.ts',
        'apps/magazine/tests/private-edition.spec.ts',
        'apps/magazine/tests/private-library.spec.ts',
        'apps/magazine/tests/private-revision.spec.ts',
      ]) {
        specs.add(spec);
      }
    } else if (file.startsWith('apps/magazine/tests/') && file.endsWith('.spec.ts')) {
      if (file === 'apps/magazine/tests/sample-issue.spec.ts' || file === 'apps/magazine/tests/sharing.spec.ts') {
        needBuildStatic = true;
      }
      if (file !== 'apps/magazine/tests/sample-issue.spec.ts' && file !== 'apps/magazine/tests/ranking.spec.ts') {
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
  if (specs.size > 0 && !needBuildStatic && !existsSync('apps/magazine/dist/index.html')) {
    needBuildStatic = true;
  }

  const tasks: Task[] = [];
  if (needBoundaryCheck) {
    tasks.push({ id: 'check:boundaries', steps: [run('tsx', 'tools/check-boundaries.ts')] });
  }
  for (const unit of UNIT_TASKS) {
    if (!unitIds.has(unit.id)) continue;
    if (unit.id === 'typecheck:learning' && unitIds.has('build:learning')) {
      tasks.push(learningTypecheckAfter('build:learning'));
    } else {
      tasks.push(unit);
    }
  }

  if (unitIds.has('build:ai-radar')) tasks.push(radarBrowser);
  if (unitIds.has('build:learning')) tasks.push(learningE2e);

  if (needBuildStatic) {
    tasks.push({
      id: 'build:static',
      steps: [run('tsx', 'apps/magazine/cli/validate-content.ts'), run('astro', 'build', '--config', 'apps/magazine/astro.config.ts')],
    });
  } else if (needValidateContent) {
    tasks.push({ id: 'validate:content', steps: [run('tsx', 'apps/magazine/cli/validate-content.ts')] });
  }

  if (needBuildPrivate) {
    tasks.push({
      id: 'build:private',
      steps: [run('astro', 'build', '--config', 'apps/magazine/astro.private.config.ts')],
    });
  }

  if (needTypecheck) {
    const syncDeps: string[] = [];
    if (needBuildStatic) syncDeps.push('build:static');
    if (needBuildPrivate) syncDeps.push('build:private');
    if (!needBuildStatic) {
      tasks.push({ id: 'astro:sync', steps: [run('astro', 'sync', '--config', 'apps/magazine/astro.config.ts')] });
      syncDeps.push('astro:sync');
    }
    tasks.push({ id: 'astro:check', steps: [run('astro', 'check', '--noSync', '--config', 'apps/magazine/astro.config.ts')], after: syncDeps });
    tasks.push({ id: 'tsc', steps: [run('tsc', '--noEmit')], after: syncDeps });
  }

  if (specs.size > 0) {
    const e2eDeps: string[] = [];
    if (needBuildStatic) e2eDeps.push('build:static');
    if (needBuildPrivate) e2eDeps.push('build:private');
    const sortedSpecs = [...specs].sort();
    tasks.push({
      id: 'e2e:changed',
      steps: [run('playwright', 'test', '--config', 'apps/magazine/playwright.config.ts', ...sortedSpecs)],
      after: e2eDeps.length ? e2eDeps : undefined,
    });
  }

  return { tasks, files };
}
