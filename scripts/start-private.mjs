// The private reader is only for this computer, regardless of shell HOST settings.
process.env.HOST = '127.0.0.1';
process.env.PORT = process.env.PORT || '4323';
await import('../build/private/server/entry.mjs');
