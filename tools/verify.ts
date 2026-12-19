import { executeDag } from './run-tasks';
import { fullTasks, fastTasks, changedTasks, type Task } from './verification-plan';

type Mode = 'full' | 'fast' | 'changed';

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
      console.log('用法: tsx tools/verify.ts [--full | --fast | --changed] [--dry-run]');
      process.exit(0);
    } else {
      console.error(`未知参数: ${arg}`);
      process.exit(2);
    }
  }
  return { mode, dryRun };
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
