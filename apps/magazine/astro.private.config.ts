import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import { tsconfigAliases } from './cli/tsconfig-aliases';

export default defineConfig({
  root: './apps/magazine/sites/private',
  srcDir: './apps/magazine/sites/private',
  outDir: './apps/magazine/build/private',
  publicDir: './apps/magazine/sites/private/static',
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
