import { defineConfig } from 'astro/config';
import { tsconfigAliases } from './scripts/tsconfig-aliases.mjs';

export default defineConfig({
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
