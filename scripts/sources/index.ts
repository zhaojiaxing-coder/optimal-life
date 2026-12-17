import { realpathSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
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
const root =
  process.env.OPTIMAL_LIFE_HOME ||
  join(
    homedir(),
    process.platform === 'darwin' ? 'Library/Application Support' : '.local/share',
    'Optimal Life',
  );
const dir = resolve(root, 'editorial', 'sources');
let parent = dir;
while (!existsSync(parent)) parent = resolve(parent, '..');
const rel = relative(realpathSync(process.cwd()), resolve(realpathSync(parent), relative(parent, dir)));
if (!rel.startsWith('..' + sep)) throw new Error('来源库须在仓外');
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
