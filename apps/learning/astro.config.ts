import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'astro/config';

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(appRoot, '../..');

export default defineConfig({
  root: appRoot,
  srcDir: path.join(appRoot, 'src'),
  outDir: path.join(appRoot, 'dist'),
  cacheDir: path.join(repoRoot, 'node_modules/.astro-learning'),
  output: 'static',
  build: {
    format: 'directory',
  },
  server: {
    host: '127.0.0.1',
    port: 4326,
  },
});
