import { spawn } from 'node:child_process';
import type { Task, CommandStep } from './verification-plan';

interface TaskResult {
  id: string;
  code: number;
  durationMs: number;
  output: string;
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

// 先校验整张任务图，避免配置错误时已启动部分构建，或等待永远不会完成的任务。
function orderTasks(tasks: Task[]): Task[] {
  const byId = new Map<string, Task>();
  for (const task of tasks) {
    if (byId.has(task.id)) throw new Error('验证任务重复 ' + task.id);
    byId.set(task.id, task);
  }

  const ordered: Task[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(id: string) {
    if (visited.has(id)) return;
    const task = byId.get(id);
    if (!task) throw new Error('未找到验证任务 ' + id);
    if (visiting.has(id)) throw new Error('验证任务存在循环依赖 ' + id);
    visiting.add(id);
    for (const dependency of task.after ?? []) visit(dependency);
    visiting.delete(id);
    visited.add(id);
    ordered.push(task);
  }
  for (const task of tasks) visit(task.id);
  return ordered;
}

export async function executeDag(tasks: Task[]): Promise<number> {
  const totalStart = Date.now();
  const pending = new Map<string, Promise<TaskResult>>();

  async function execute(task: Task): Promise<TaskResult> {
    const dependencies = await Promise.all((task.after ?? []).map(id => pending.get(id)!));
    const failure = dependencies.find(result => result.code !== 0);
    if (failure) {
      console.log(`  - ${task.id} (skipped)`);
      return { id: task.id, code: -1, durationMs: 0, output: `因前置任务 ${failure.id} 失败而跳过` };
    }
    console.log(`  ▶ ${task.id}`);
    const result = await runTask(task);
    const sec = (result.durationMs / 1000).toFixed(2);
    console.log(`  ${result.code === 0 ? '✓' : '✗'} ${task.id} (${sec}s)`);
    return result;
  }

  for (const task of orderTasks(tasks)) pending.set(task.id, execute(task));
  const results = await Promise.all(pending.values());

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
