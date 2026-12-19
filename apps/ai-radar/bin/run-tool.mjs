import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const [, , tool, ...args] = process.argv;

const TOOL_TARGETS = {
  tsc: 'typescript/bin/tsc',
  tsx: 'tsx/cli',
};

if (!tool || !(tool in TOOL_TARGETS)) {
  console.error(`Unknown tool: ${tool ?? '(none)'}. Expected one of: ${Object.keys(TOOL_TARGETS).join(', ')}`);
  process.exit(2);
}

const resolved = require.resolve(TOOL_TARGETS[tool]);
const result = spawnSync(process.execPath, [resolved, ...args], {
  stdio: 'inherit',
  env: process.env,
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
