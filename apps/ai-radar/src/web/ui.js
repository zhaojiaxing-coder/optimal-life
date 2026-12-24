/**
 * @typedef {import('../domain/schemas.js').RadarItem} RadarItem
 * @typedef {import('../domain/schemas.js').Edition} Edition
 * @typedef {import('../domain/schemas.js').FavoriteEntry} FavoriteEntry
 * @typedef {import('../domain/schemas.js').EvaluationRecord} EvaluationRecord
 * @typedef {import('../domain/schemas.js').RunStatus} RunStatus
 *
 * @typedef {Object} RadarCapabilities
 * @property {boolean} llmConfigured
 * @property {boolean} codexAvailable
 *
 * @typedef {Object} RadarStateData
 * @property {string} today
 * @property {string[]} dates
 * @property {string | null} selectedDate
 * @property {Edition | null} edition
 * @property {RunStatus | null} latestRun
 * @property {RunStatus | null} activeRun
 * @property {FavoriteEntry[]} favorites
 * @property {EvaluationRecord[]} recentEvaluations
 * @property {Record<string, string>} evaluationPrompts
 * @property {RadarCapabilities} capabilities
 *
 * @typedef {Object} RadarClientState
 * @property {RadarStateData | null} data
 * @property {'edition' | 'favorites'} activeTab
 * @property {Set<string>} busyEvaluate
 * @property {boolean} busyGenerate
 * @property {Set<string>} promptOpen
 * @property {Map<string, string>} baselines
 * @property {Map<string, EvaluationRecord>} evalByItem
 *
 * @typedef {Object} CardActions
 * @property {RadarClientState} state
 * @property {(date?: string) => Promise<void>} loadState
 * @property {() => void} renderAll
 *
 * @typedef {Error & { status?: number; payload?: Record<string, unknown> }} ApiError
 */

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {string} [className]
 * @param {string | number | null} [text]
 * @returns {HTMLElementTagNameMap[K]}
 */
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

/**
 * @param {unknown} url
 * @returns {string}
 */
export function safeHref(url) {
  if (typeof url !== 'string') return '#';
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '#';
    if (parsed.username || parsed.password) return '#';
    return parsed.toString();
  } catch {
    return '#';
  }
}

/**
 * @param {string} message
 */
export function showToast(message) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const toast = el('div', 'toast', message);
  region.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

/**
 * @param {unknown} err
 * @returns {string}
 */
export function getErrorMessage(err) {
  return err instanceof Error ? err.message : String(err);
}

/**
 * @param {string} path
 * @param {RequestInit} [options]
 * @returns {Promise<Record<string, unknown>>}
 */
export async function apiFetch(path, options = {}) {
  const extraHeaders = options.headers && !(options.headers instanceof Headers) && !Array.isArray(options.headers)
    ? options.headers
    : {};
  const res = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...extraHeaders,
    },
  });
  /** @type {unknown} */
  const rawPayload = await res.json().catch(() => ({}));
  const payload = typeof rawPayload === 'object' && rawPayload !== null
    ? /** @type {Record<string, unknown>} */ (rawPayload)
    : {};
  if (!res.ok) {
    const msg = typeof payload.error === 'string' ? payload.error : `请求失败 (${res.status})`;
    /** @type {ApiError} */
    const err = new Error(msg);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}
