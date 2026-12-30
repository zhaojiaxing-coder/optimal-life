import { home, openLibrary, openStudy, type DB } from '@server/storage/database';

export function read<T>(fn: (db: DB) => T) {
  const db = openLibrary(home(), false, true);
  let inTransaction = false;
  try {
    db.exec('BEGIN DEFERRED');
    inTransaction = true;
    return fn(db);
  } finally {
    if (inTransaction) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // Ignore rollback failure when closing a read-only handle.
      }
    }
    db.close();
  }
}
export function study<T>(fn: (db: DB) => T, write = false) {
  const db = openStudy(home(), false, !write);
  try {
    return fn(db);
  } finally {
    db.close();
  }
}
