import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { home, outside } from '@server/storage/database';
import { topics } from '@server/sources/catalog';
import { sync } from '@server/sources/sync';

const args = process.argv.slice(2);
const selected = args[0] === '--topic';
if (
  selected
    ? args.length !== 2 || !Object.hasOwn(topics, args[1]!)
    : args.length > 1 || args.some((a) => !['--refresh', '--offline', '--more'].includes(a))
)
  throw new Error(
    '可用参数 --refresh、--offline、--more 或 --topic 方向。支持 ' + Object.keys(topics).join('、'),
  );
const dir = outside(join(home(), 'editorial', 'sources'));
mkdirSync(dir, { recursive: true, mode: 0o700 });

const { coverage, report, summary, failures } = await sync(dir, {
  topic: selected ? args[1] : undefined,
  offline: args.includes('--offline'),
  refresh: args.includes('--refresh'),
  more: args.includes('--more'),
});
console.table(coverage);
console.log(dir, report, '失败记录', failures.length, '本轮', summary);
if (selected ? report.missing.includes(args[1]!) : report.missing.length) process.exitCode = 1;
