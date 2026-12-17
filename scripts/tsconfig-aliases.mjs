import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function tsconfigAliases() {
  const tsconfig = JSON.parse(readFileSync(resolve(rootDir, 'tsconfig.json'), 'utf8'));
  const paths = tsconfig.compilerOptions?.paths ?? {};
  return Object.entries(paths).map(([key, targets]) => {
    const target = targets[0];
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\*', '(.+)');
    return {
      find: new RegExp(`^${escaped}$`),
      replacement: resolve(rootDir, target.replace('*', '$1')),
    };
  });
}
