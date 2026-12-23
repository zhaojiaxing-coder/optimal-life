import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(appRoot, '../..');
const [, , tool, ...args] = process.argv;

const ALLOWED_TOOLS = new Set(['astro', 'playwright', 'tsc', 'tsx']);

if (!tool || !ALLOWED_TOOLS.has(tool)) {
  console.error(
    `Unknown tool: ${tool ?? '(none)'}. Expected one of: ${[...ALLOWED_TOOLS].join(', ')}`,
  );
  process.exit(2);
}

const binName = process.platform === 'win32' ? `${tool}.cmd` : tool;
const candidates = [
  path.join(appRoot, 'node_modules/.bin', binName),
  path.join(repoRoot, 'node_modules/.bin', binName),
];
const resolved = candidates.find((candidate) => existsSync(candidate));

if (!resolved) {
  console.error(`Could not find "${tool}" in local or root node_modules/.bin.`);
  process.exit(1);
}

function quoteWindowsCmdArg(arg) {
  if (/[\r\n]/.test(arg)) {
    throw new Error('Refusing to pass newline in Windows command argument.');
  }
  if (arg === '' || /[\s"&|<>^()%!]/.test(arg)) {
    return `"${arg.replace(/"/g, '""')}"`;
  }
  return arg;
}

const isWin = process.platform === 'win32';
const result = isWin
  ? spawnSync(
      quoteWindowsCmdArg(resolved),
      args.map(quoteWindowsCmdArg),
      {
        stdio: 'inherit',
        env: process.env,
        shell: true,
      },
    )
  : spawnSync(resolved, args, {
      stdio: 'inherit',
      env: process.env,
      shell: false,
    });

if (result.error) {
  console.error(result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
