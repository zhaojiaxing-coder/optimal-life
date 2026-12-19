import { home, openLibrary, openStudy, type DB } from '@server/storage/database';

export function read<T>(fn: (db: DB) => T) {
  const db = openLibrary(home(), false, true);
  try {
    db.exec('BEGIN');
    return fn(db);
  } finally {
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
