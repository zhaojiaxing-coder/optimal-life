import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { StoredWork } from '@server/storage/read';

export function selected(): StoredWork[] {
  return JSON.parse(readFileSync(join(process.env.OL_SHARED_STAGE!, 'entries.json'), 'utf8'));
}
