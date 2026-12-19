import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { home, openLibrary } from '@server/storage/database';
import { daily } from '@server/publishing/daily';
import { draft, candidates, review, approve } from '@server/editorial/review';

const [command = 'preview', id, hash, by, ...extra] = process.argv.slice(2);
const root = home();
const usage =
  '用法 pnpm daily list | draft <候选摘要> | review <候选摘要> | approve <候选摘要> <核对摘要> machine|owner | preview | publish';
try {
  if (command === 'list' && !id) {
    const db = existsSync(join(root, 'reading.sqlite'))
      ? openLibrary(root, false, true)
      : undefined;
    try {
      for (const item of candidates(root, db))
        console.log(item.id, item.status, item.topic, item.title);
    } finally {
      db?.close();
    }
  } else if (command === 'draft' && id && !hash) {
    console.log(draft(root, id));
  } else if (command === 'review' && id && !hash) {
    const { data, article, hash } = review(root, id);
    const start = article.body!.indexOf(data.locator.trim());
    console.log(
      article.title,
      article.url,
      '\n',
      article.body!.slice(Math.max(0, start - 150), start + data.locator.length + 200),
    );
    console.log(JSON.stringify(data, null, 2));
    console.log('请逐项核对原意、署名和适用范围。核对摘要', hash);
  } else if (
    command === 'approve' &&
    id &&
    hash &&
    (by === 'machine' || by === 'owner') &&
    !extra.length
  ) {
    const db = openLibrary(root);
    try {
      console.log('已入私人阅读库', await approve(db, root, id, hash, by));
    } finally {
      db.close();
    }
  } else if ((command === 'preview' || command === 'publish' || command === 'startup') && !id) {
    const db = openLibrary(root);
    try {
      const { state, item, leads, skipped } = daily(db, root, new Date(), command === 'preview');
      for (const reason of skipped) console.warn('跳过', reason);
      if (!item) console.log('缺少合格主文，保留最近一期。尚无期次时显示准备中。');
      else {
        console.log(
          state === 'preview' ? '预览，未写入' : state === 'issued' ? '今天已发刊' : '私人发刊成功',
          item.issueCode,
          item.plannedDate,
        );
        for (const slot of [item.leadWork, item.knowledgeWork, item.discoveryWork, item.artWork])
          if (slot) console.log(slot.sectionLabel, slot.slug, slot.version);
      }
      console.log('可用主文储备', leads, leads < 3 ? '· 建议用 pnpm daily list 选稿补充' : '');
    } finally {
      db.close();
    }
  } else throw new Error(usage);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  if (command === 'startup' && !id) console.warn('未能完成发刊，仍启动私人站以便阅读已有期次。');
  else process.exitCode = 1;
}
