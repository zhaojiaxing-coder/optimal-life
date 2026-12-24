import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, basename, resolve } from 'node:path';
import { load } from 'cheerio';
import { activate, selection } from '../storage/sharing';
import { digest, objectFile, openLibrary, outside } from '../storage/database';

const REPO_ROOT = resolve(import.meta.dirname, '../../../..');
const ALLOWED_ENV_KEYS = [
  'PATH',
  'HOME',
  'USER',
  'TMPDIR',
  'TMP',
  'TEMP',
  'LANG',
  'LC_ALL',
  'TERM',
  'NODE_OPTIONS',
  'NODE_EXTRA_CA_CERTS',
  'SSL_CERT_FILE',
  'PNPM_HOME',
  'COREPACK_HOME',
  'XDG_CACHE_HOME',
  'XDG_CONFIG_HOME',
] as const;

export function currentSite(root: string) {
  const db = openLibrary(root, false, true);
  try {
    const release = String(
      db.prepare('SELECT release FROM shared_build WHERE singleton=1').get()?.release,
    );
    const site = outside(join(root, 'shared', release, 'site'));
    if (!/^release-[a-zA-Z0-9]+$/.test(release) || !existsSync(join(site, 'index.html')))
      throw new Error('请重新生成共享精选');
    return site;
  } finally {
    db.close();
  }
}

export async function buildShared(root: string) {
  const base = outside(join(root, 'shared'));
  mkdirSync(base, { recursive: true, mode: 0o700 });
  const stage = mkdtempSync(join(base, 'release-'));
  const site = join(stage, 'site');
  try {
    const db = openLibrary(root);
    try {
      db.exec('BEGIN');
      const { entries, files, key } = selection(db, root);
      db.exec('COMMIT');
      const input = join(stage, 'entries.json');
      writeFileSync(input, JSON.stringify(entries), { mode: 0o600 });
      const env: NodeJS.ProcessEnv = {};
      for (const key of ALLOWED_ENV_KEYS) {
        const value = process.env[key];
        if (value !== undefined) env[key] = value;
      }
      env.OL_SHARED_STAGE = stage;
      await promisify(execFile)(
        'pnpm',
        ['exec', 'astro', 'build', '--config', 'apps/magazine/astro.shared.config.ts'],
        { env, cwd: REPO_ROOT },
      );
      rmSync(input);
      if (!existsSync(join(site, 'index.html'))) throw new Error('缺少精选目录');
      if (files.size) mkdirSync(join(site, 'media'));
      for (const [hash, ext] of files) {
        if (!/^(jpeg|png|webp|avif|gif)$/.test(ext)) throw new Error('不支持的图片类型');
        const bytes = readFileSync(objectFile(root, hash));
        if (digest(bytes) !== hash) throw new Error('图片已变化');
        writeFileSync(join(site, 'media', hash + '.' + ext), bytes);
      }
      const index = entries.map(({ data }) => {
        const $ = load(readFileSync(join(site, 'works', data.slug, 'index.html'), 'utf8'));
        if (!$('h1').length) throw new Error('精选作品缺少标题');
        return {
          slug: data.slug,
          text: $('.article-header, .prose, .photo-gallery, .article-cover')
            .text()
            .replace(/\s+/g, ' ')
            .trim(),
        };
      });
      writeFileSync(join(site, 'search.json'), JSON.stringify(index));
      writeFileSync(join(stage, '.generated'), basename(stage), { mode: 0o600 });
      activate(db, root, key, basename(stage));
      return site;
    } finally {
      db.close();
    }
  } catch (e) {
    rmSync(stage, { recursive: true, force: true });
    throw e;
  }
}
