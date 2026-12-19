import { home, openLibrary, openStudy } from '@server/storage/database';
import { importFolder, indexWork } from '@server/storage/import';
import { rebuild } from '@server/search/search';
import { exportStudy, exportLibrary, restore, snapshot, verify } from '@server/storage/archive';

const root = home();
const [command, input, dest] = process.argv.slice(2);
if (command === 'init' || command === 'seed' || command === 'import' || command === 'reindex') {
  const init = command === 'init' || command === 'seed';
  const db = openLibrary(root, init);
  try {
    if (init) openStudy(root, true).close();
    if (command === 'seed') await importFolder(db, root, process.cwd(), true);
    if (command === 'import') {
      if (!input) throw new Error('请提供导入包目录');
      await importFolder(db, root, input);
    }
    if (command === 'reindex') rebuild(db, indexWork);
    console.log('已处理', command, root);
  } finally {
    db.close();
  }
} else if (command === 'verify') console.log(root, verify(root));
else if (command === 'backup' && input) console.log('备份完成', await snapshot(root, input));
else if (command === 'restore' && input && dest) {
  await restore(input, dest);
  console.log('已恢复到', dest);
} else if (command === 'export-study' && input) {
  await exportStudy(root, input);
  console.log('已导出私人书房', input);
} else if (command === 'export' && input) {
  await exportLibrary(root, input);
  console.log('已导出阅读库', input);
} else
  throw new Error(
    '用法 pnpm library init | seed | import <目录> | verify | reindex | backup <备份根目录> | restore <快照> <新目录> | export <新目录> | export-study <新目录>',
  );
