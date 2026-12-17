import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { instruction } from './ranking';

export function localModel(dir: string) {
  const python = join(dir, 'runtime/bin/python');
  const weights = join(dir, 'qwen3-4b');
  if (!existsSync(python) || !existsSync(join(weights, 'model.safetensors')))
    throw new Error('未安装本机初审模型，请按来源文档配置 MLX 和 Qwen');
  const worker = spawn(
    python,
    ['-I', '-u', fileURLToPath(new URL('./infer.py', import.meta.url)), weights],
    {
      env: {
        HOME: process.env.HOME,
        PATH: '/usr/bin:/bin',
        HF_HUB_OFFLINE: '1',
        HF_HUB_DISABLE_TELEMETRY: '1',
        TOKENIZERS_PARALLELISM: 'false',
      },
      stdio: ['pipe', 'pipe', 'inherit'],
    },
  );
  const lines = createInterface({ input: worker.stdout })[Symbol.asyncIterator]();
  worker.on('error', () => worker.stdout.destroy());
  worker.stdin.on('error', () => worker.kill());
  return {
    async infer(data: unknown, retry = false) {
      if (worker.exitCode !== null || worker.killed) throw new Error('模型进程已结束');
      const messages = [
        {
          role: 'system',
          content:
            instruction +
            (retry
              ? ' 请先选一个 id，直接复制该 id 下的 anchor 字段，绝对不要复制 text 字段。再次确认 evidence 和 anchor 来自同一行。'
              : ''),
        },
        { role: 'user', content: JSON.stringify(data).replaceAll('<', '\\u003c') },
      ];
      worker.stdin.write(JSON.stringify(messages) + '\n');
      const timer = setTimeout(() => worker.kill('SIGKILL'), 120000);
      try {
        const line = await lines.next();
        if (line.done) throw new Error('模型进程不可用');
        const raw = JSON.parse(line.value);
        if (typeof raw !== 'string') throw new Error('推理失败');
        return JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));
      } finally {
        clearTimeout(timer);
      }
    },
    close() {
      worker.stdin.end();
    },
  };
}
