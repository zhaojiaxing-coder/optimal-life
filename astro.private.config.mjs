import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import { tsconfigAliases } from './scripts/tsconfig-aliases.mjs';

export default defineConfig({
  root: './private',
  srcDir: './private',
  outDir: './build/private',
  publicDir: './private/static',
  cacheDir: './node_modules/.astro-private',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { host: '127.0.0.1', port: 4323 },
  vite: {
    resolve: {
      alias: tsconfigAliases(),
    },
  },
});
