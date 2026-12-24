import { unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { EditionSchema, RunStatusSchema, SeenEventSchema } from '../domain/schemas.js';
import { readJsonValidatedSync, withFileMutex, writeJsonAtomicSync } from './atomic-json.js';
import type { RadarStore } from './store.js';

// 日报、已见事件和运行记录来自同一批数据。重启时只重放本地写入，不重新抓取或请求模型。
const CommitSchema = z.object({
  edition: EditionSchema,
  events: z.array(SeenEventSchema),
  run: RunStatusSchema,
}).refine(({ edition, run, events }) =>
  edition.date === run.date && edition.status === run.status &&
  events.length === edition.items.length &&
  events.every((event, index) => event.lastReportedDate === edition.date &&
    event.eventKey === edition.items[index]?.eventKey),
  '待恢复的日报、事件与运行记录不匹配',
);

type EditionCommit = z.infer<typeof CommitSchema>;

async function apply(store: RadarStore, file: string, batch: EditionCommit) {
  await store.saveEdition(batch.edition);
  await store.recordSeenEvents(batch.events);
  await store.saveRun(batch.run);
  unlinkSync(file);
}

// 通过跨进程文件锁串行化同一数据目录的写入；先恢复上一次中断的批次，避免新批次覆盖它。
export function commitEdition(store: RadarStore, next?: EditionCommit): Promise<void> {
  const file = join(store.dataDir, 'pending-edition.json');
  return withFileMutex(file, async () => {
    const pending = readJsonValidatedSync(file, CommitSchema.optional(), () => undefined);
    if (pending) await apply(store, file, pending);
    if (!next) return;
    const batch = CommitSchema.parse(next);
    writeJsonAtomicSync(file, batch);
    await apply(store, file, batch);
  });
}
