export function isRedirectFailure(error: unknown): boolean {
  if (!(error instanceof TypeError)) return false;
  if (/redirect/i.test(error.message)) return true;
  return error.cause instanceof Error && /redirect/i.test(error.cause.message);
}

export class ResponseTooLargeError extends Error {
  constructor(maxBytes: number) {
    super(`响应内容超过 ${Math.round(maxBytes / (1024 * 1024))} MB 上限`);
    this.name = 'ResponseTooLargeError';
  }
}

export async function readResponseTextWithLimit(
  res: Response,
  maxBytes: number,
): Promise<string> {
  const contentLength = res.headers.get('content-length');
  if (contentLength) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      await res.body?.cancel().catch(() => undefined);
      throw new ResponseTooLargeError(maxBytes);
    }
  }

  if (!res.body) {
    return '';
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new ResponseTooLargeError(maxBytes);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks).toString('utf8');
}
