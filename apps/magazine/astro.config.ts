import { defineConfig } from 'astro/config';
import { tsconfigAliases } from './cli/tsconfig-aliases';

export default defineConfig({
  srcDir: './apps/magazine/sites/demo',
  publicDir: './apps/magazine/sites/demo/public',
  outDir: './apps/magazine/dist',
  output: 'static',
  build: {
    format: 'directory',
  },
  server: {
    host: '127.0.0.1',
    port: 4321,
  },
  vite: {
    resolve: {
      alias: tsconfigAliases(),
    },
  },
});
