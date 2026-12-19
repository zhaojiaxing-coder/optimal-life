import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// The private reader is only for this computer, regardless of shell HOST settings.
process.env.HOST = '127.0.0.1';
process.env.PORT = process.env.PORT || '4323';

// Astro imports route chunks on demand. A later build replaces their hashed filenames.
// Keep the server and its matching client assets together for this process's lifetime.
const build = join(import.meta.dirname, '../build');
const runtime = mkdtempSync(join(build, 'private-run-'));
process.once('exit', () => rmSync(runtime, { recursive: true, force: true }));
process.once('SIGINT', () => process.exit(130));
process.once('SIGTERM', () => process.exit(143));
cpSync(join(build, 'private'), runtime, { recursive: true });
await import(pathToFileURL(join(runtime, 'server/entry.mjs')).href);
