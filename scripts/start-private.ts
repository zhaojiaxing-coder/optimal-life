// The private reader is only for this computer, regardless of shell HOST settings.
process.env.HOST = '127.0.0.1';
process.env.PORT = process.env.PORT || '4323';
const entry = new URL('../build/private/server/entry.mjs', import.meta.url).href;
await import(entry);
