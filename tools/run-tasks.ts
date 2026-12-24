import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import type { Task, CommandStep } from './verification-plan';

interface TaskResult {
  id: string;
  code: number;
  durationMs: number;
  output: string;
}

const DEFAULT_TASK_TIMEOUT_MS = 10 * 60 * 1000;

function resolveConcurrency(): number {
  const raw = Number(process.env.VERIFY_CONCURRENCY);
  if (Number.isInteger(raw) && raw > 0) return raw;
  const cores = typeof availableParallelism === 'function' ? availableParallelism() : 4;
  return Math.max(2, Math.min(6, cores));
}

function resolveTaskTimeoutMs(): number {
  const raw = Number(process.env.VERIFY_TASK_TIMEOUT_MS);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return DEFAULT_TASK_TIMEOUT_MS;
}

function runStep(step: CommandStep, timeoutMs: number): Promise<{ code: number; output: string }> {
  return new Promise((resolve) => {
    const child = spawn(step.cmd, step.args, {
      shell: false,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const chunks: string[] = [];
    let settled = false;
    let killTimer: ReturnType<typeof setTimeout> | undefined;
    const finish = (code: number) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      resolve({ code, output: chunks.join('') });
    };
    const timer = setTimeout(() => {
      chunks.push(`\n[verify] 任务超时（${timeoutMs}ms），正在终止进程\n`);
      child.kill('SIGTERM');
      killTimer = setTimeout(() => child.kill('SIGKILL'), 5000);
    }, timeoutMs);
    timer.unref?.();
    child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk.toString('utf8')));
    child.stderr.on('data', (chunk: Buffer) => chunks.push(chunk.toString('utf8')));
    child.on('error', (err) => {
      chunks.push(err.message);
      finish(1);
    });
    child.on('close', (code) => {
      finish(code ?? 1);
    });
  });
}

async function runTask(task: Task, timeoutMs: number): Promise<TaskResult> {
  const started = Date.now();
  const outputs: string[] = [];
  for (const step of task.steps) {
    const res = await runStep(step, timeoutMs);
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
  const ordered = orderTasks(tasks);
  const concurrency = resolveConcurrency();
  const timeoutMs = resolveTaskTimeoutMs();
  const results = new Map<string, TaskResult>();
  const pending = new Set(ordered.map((task) => task.id));
  const running = new Set<string>();

  await new Promise<void>((resolveAll) => {
    const pump = () => {
      if (pending.size === 0 && running.size === 0) {
        resolveAll();
        return;
      }
      for (const task of ordered) {
        if (!pending.has(task.id)) continue;
        const deps = task.after ?? [];
        if (deps.some((id) => !results.has(id))) continue;
        const failure = deps.map((id) => results.get(id)!).find((res) => res.code !== 0);
        if (failure) {
          pending.delete(task.id);
          console.log(`  - ${task.id} (skipped)`);
          results.set(task.id, {
            id: task.id,
            code: -1,
            durationMs: 0,
            output: `因前置任务 ${failure.id} 失败而跳过`,
          });
          continue;
        }
        if (running.size >= concurrency) break;
        pending.delete(task.id);
        running.add(task.id);
        console.log(`  ▶ ${task.id}`);
        void runTask(task, timeoutMs).then((result) => {
          running.delete(task.id);
          results.set(task.id, result);
          const sec = (result.durationMs / 1000).toFixed(2);
          console.log(`  ${result.code === 0 ? '✓' : '✗'} ${task.id} (${sec}s)`);
          pump();
        });
      }
      if (pending.size === 0 && running.size === 0) resolveAll();
    };
    pump();
  });

  const finalResults = ordered.map((task) => results.get(task.id)!);
  const totalSec = ((Date.now() - totalStart) / 1000).toFixed(2);
  console.log('\n验证汇总：');
  for (const res of finalResults) {
    const status = res.code === 0 ? 'PASS' : res.code === -1 ? 'SKIP' : `FAIL(${res.code})`;
    const sec = (res.durationMs / 1000).toFixed(2) + 's';
    console.log(`  ${status.padEnd(8)} ${res.id.padEnd(20)} ${sec}`);
  }
  console.log(`总耗时：${totalSec}s`);

  const failures = finalResults.filter((r) => r.code > 0);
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
