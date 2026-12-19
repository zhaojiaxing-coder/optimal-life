import { defineConfig } from 'astro/config';
import { tsconfigAliases } from './cli/tsconfig-aliases';

if (!process.env.OL_SHARED_STAGE) throw new Error('请通过 pnpm shared build 生成精选');

export default defineConfig({
  root: './apps/magazine/sites/curated',
  srcDir: './apps/magazine/sites/curated',
  outDir: process.env.OL_SHARED_STAGE + '/site',
  publicDir: './apps/magazine/sites/curated/static',
  cacheDir: './node_modules/.astro-shared',
  output: 'static',
  vite: {
    resolve: {
      alias: tsconfigAliases(),
    },
  },
});
