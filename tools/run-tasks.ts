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

export async function executeDag(tasks: Task[]): Promise<number> {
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
