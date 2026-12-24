export const DEFAULT_MAX_JSON_BYTES = 64 * 1024;

export type JsonBodyResult =
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413; message: string };

export async function readJsonBody(
  request: Request,
  maxBytes = DEFAULT_MAX_JSON_BYTES,
): Promise<JsonBodyResult> {
  const contentType = request.headers.get('content-type') ?? '';
  const mediaType = contentType.split(';', 1)[0]?.trim().toLowerCase();
  if (mediaType !== 'application/json') {
    await request.body?.cancel().catch(() => {});
    return { ok: false, status: 400, message: '请求类型须为 application/json' };
  }

  const lengthHeader = request.headers.get('content-length');
  if (lengthHeader !== null) {
    const declared = Number(lengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      await request.body?.cancel().catch(() => {});
      return { ok: false, status: 413, message: '请求体过大' };
    }
  }

  if (!request.body) {
    return { ok: false, status: 400, message: '请求体为空' };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, status: 413, message: '请求体过大' };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400, message: '请求体读取失败' };
  } finally {
    reader.releaseLock();
  }

  try {
    const text = Buffer.concat(chunks).toString('utf8');
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, message: '请求体不是合法 JSON' };
  }
}
