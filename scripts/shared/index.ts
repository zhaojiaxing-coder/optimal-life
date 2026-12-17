import { home, openLibrary } from '@server/storage/database';
import { buildShared, currentSite } from '@server/shared/build';
import { serve } from '../static-server.mjs';

const root = home();
const [command = 'list', ...extra] = process.argv.slice(2);
if (extra.length) throw new Error('不接受额外参数');
if (command === 'build') {
  console.log('已生成本机精选，尚未对外部署', await buildShared(root));
} else if (command === 'preview') {
  currentSite(root);
  serve(() => currentSite(root), Number(process.env.PREVIEW_PORT ?? 4324));
} else if (command === 'list') {
  const db = openLibrary(root, false, true);
  try {
    const rows = db
      .prepare(
        `SELECT p.slug,v.version,p.status,p.visibility FROM publications p
      JOIN versions v ON v.id=p.version_id WHERE p.status!='withdrawn' ORDER BY p.id DESC`,
      )
      .all();
    if (!rows.length) console.log('尚未选择共享作品，全部为私人阅读。');
    else console.table(rows);
  } finally {
    db.close();
  }
} else throw new Error('用法 pnpm shared list | build | preview');
