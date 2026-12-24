import { setTimeout as delay } from 'node:timers/promises';
import { validateAiBaseUrl, type AiLlmConfig } from '../config/env.js';
import {
  isRedirectFailure,
  readResponseTextWithLimit,
  ResponseTooLargeError,
} from '../domain/http-body.js';
import { redactSecrets } from '../domain/sanitize.js';

export interface ChatCompletionMessage {
  role: 'system' | 'user';
  content: string;
}

export interface JsonLlmClient {
  readonly id: string;
  completeJson(messages: ChatCompletionMessage[]): Promise<unknown>;
}

export class AiClientError extends Error {
  readonly status?: number;
  readonly fatal: boolean;

  constructor(message: string, options: { status?: number; fatal?: boolean } = {}) {
    super(redactSecrets(message));
    this.name = 'AiClientError';
    this.status = options.status;
    this.fatal = options.fatal ?? false;
  }
}

const MAX_LLM_RESPONSE_BYTES = 1 * 1024 * 1024;
const MAX_ATTEMPTS = 3;
const MAX_RETRY_DELAY_MS = 5_000;

function stripJsonCodeFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i);
  return match?.[1] ? match[1].trim() : trimmed;
}

function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(Math.round(seconds * 1000), MAX_RETRY_DELAY_MS);
  }
  const targetMs = Date.parse(trimmed);
  if (Number.isFinite(targetMs)) {
    return Math.max(0, Math.min(targetMs - Date.now(), MAX_RETRY_DELAY_MS));
  }
  return undefined;
}

export function createOpenAiJsonClient(
  config: AiLlmConfig,
  fetchImpl: typeof fetch = fetch,
): JsonLlmClient {
  const validatedBaseUrl = validateAiBaseUrl(config.baseUrl);
  const endpoint = `${validatedBaseUrl}/chat/completions`;
  return {
    id: config.effort ? `${config.model}@${config.effort}` : config.model,
    async completeJson(messages: ChatCompletionMessage[]): Promise<unknown> {
      let lastError: unknown;
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), config.timeoutMs);
        let retryDelayMs: number | undefined;
        try {
          const body: Record<string, unknown> = {
            model: config.model,
            messages,
            response_format: { type: 'json_object' },
            max_tokens: 8192,
          };
          if (config.effort) body.reasoning_effort = config.effort;

          const res = await fetchImpl(endpoint, {
            method: 'POST',
            redirect: 'error',
            signal: ac.signal,
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${config.apiKey}`,
            },
            body: JSON.stringify(body),
          });

          if (!res.ok) {
            const retryAfterHeader = res.headers.get('retry-after');
            await res.body?.cancel().catch(() => undefined);
            const fatal =
              res.status === 400 ||
              res.status === 401 ||
              res.status === 402 ||
              res.status === 403 ||
              res.status === 404;
            if ((res.status === 429 || res.status === 503) && attempt < MAX_ATTEMPTS - 1) {
              retryDelayMs =
                parseRetryAfterMs(retryAfterHeader) ??
                Math.min(500 * 2 ** attempt, MAX_RETRY_DELAY_MS);
            }
            throw new AiClientError(`模型接口返回 HTTP ${res.status}`, {
              status: res.status,
              fatal,
            });
          }

          const rawText = await readResponseTextWithLimit(res, MAX_LLM_RESPONSE_BYTES);
          const payload = JSON.parse(rawText) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = payload.choices?.[0]?.message?.content;
          if (!content) {
            throw new AiClientError('模型返回内容为空', { fatal: false });
          }
          const cleaned = stripJsonCodeFence(content);
          return JSON.parse(cleaned) as unknown;
        } catch (error) {
          lastError = error;
          if (error instanceof ResponseTooLargeError) {
            throw new AiClientError(error.message, { fatal: true });
          }
          if (isRedirectFailure(error)) {
            throw new AiClientError('模型接口返回重定向，已按安全策略拒绝', { fatal: true });
          }
          if (error instanceof AiClientError && error.fatal) {
            throw error;
          }
        } finally {
          clearTimeout(timer);
        }
        if (retryDelayMs !== undefined && retryDelayMs > 0) {
          await delay(retryDelayMs);
        }
      }
      if (lastError instanceof AiClientError) {
        throw lastError;
      }
      if (lastError instanceof Error) {
        throw new AiClientError(lastError.message);
      }
      throw new AiClientError(String(lastError));
    },
  };
}
