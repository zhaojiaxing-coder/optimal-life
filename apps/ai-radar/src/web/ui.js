export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function safeHref(url) {
  if (typeof url !== 'string') return '#';
  if (url.startsWith('https://') || url.startsWith('http://')) return url;
  return '#';
}

export function showToast(message) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const toast = el('div', 'toast', message);
  region.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

export async function apiFetch(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(payload.error || `请求失败 (${res.status})`);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}
