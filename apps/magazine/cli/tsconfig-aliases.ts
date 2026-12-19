import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

interface TsConfig {
  compilerOptions?: {
    paths?: Record<string, string[]>;
  };
}

export function tsconfigAliases(): { find: RegExp; replacement: string }[] {
  const tsconfig = JSON.parse(readFileSync(resolve(rootDir, 'tsconfig.json'), 'utf8')) as TsConfig;
  const paths = tsconfig.compilerOptions?.paths ?? {};
  return Object.entries(paths).flatMap(([key, targets]) => {
    const target = targets[0];
    if (!target) return [];
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\*', '(.+)');
    return [
      {
        find: new RegExp(`^${escaped}$`),
        replacement: resolve(rootDir, target.replace('*', '$1')),
      },
    ];
  });
}
