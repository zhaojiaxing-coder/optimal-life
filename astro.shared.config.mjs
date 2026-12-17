import { defineConfig } from 'astro/config';
import { tsconfigAliases } from './scripts/tsconfig-aliases.mjs';
if (!process.env.OL_SHARED_STAGE) throw new Error('请通过 pnpm shared build 生成精选');
export default defineConfig({
  root: './shared',
  srcDir: './shared',
  outDir: process.env.OL_SHARED_STAGE + '/site',
  publicDir: './shared/static',
  cacheDir: './node_modules/.astro-shared',
  output: 'static',
  vite: {
    resolve: {
      alias: tsconfigAliases(),
    },
  },
});
