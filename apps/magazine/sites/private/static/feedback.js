// @ts-check
// Explicit clicks only. Keep failed submissions visible and retryable.

/** @typedef {import('@/lib/api-contracts').ShelfVote} ShelfVote */
/** @typedef {import('@/lib/api-contracts').ShelfVoteValue} ShelfVoteValue */
/** @typedef {import('@/lib/api-contracts').ShelfVoteResponse} ShelfVoteResponse */

/**
 * @param {string | undefined} raw
 * @returns {ShelfVoteValue | null | undefined}
 */
function parseVote(raw) {
  if (!raw) return null;
  if (raw === 'useful' || raw === 'save' || raw === 'known' || raw === 'shallow' || raw === 'later') {
    return raw;
  }
  return undefined;
}

document.addEventListener('click', async (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('button[data-vote]');
  if (!(button instanceof HTMLButtonElement)) return;
  const box = button.closest('[data-feedback]');
  if (!(box instanceof HTMLFieldSetElement) || box.disabled) return;
  const status = box.querySelector('[role=status]');
  if (!(status instanceof HTMLElement)) return;
  const vote = parseVote(button.dataset.vote);
  if (vote === undefined) return;
  /** @type {ShelfVote} */
  const payload = {
    digest: box.dataset.feedback ?? '',
    revision: Number(box.dataset.revision),
    vote,
  };
  box.disabled = true;
  status.textContent = '保存中…';
  try {
    const response = await fetch('/shelf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      status.textContent =
        response.status === 409 ? '记录已有变化，请刷新后再选。' : '未保存，请稍后重试。';
      return;
    }
    /** @type {unknown} */
    const data = await response.json();
    if (
      !data ||
      typeof data !== 'object' ||
      !('revision' in data) ||
      typeof data.revision !== 'number'
    ) {
      throw new Error();
    }
    /** @type {ShelfVoteResponse} */
    const ok = { revision: data.revision };
    box.dataset.revision = String(ok.revision);
    status.textContent = vote ? '已保存，推荐已更新。' : '已撤销反馈。';
    for (const option of box.querySelectorAll('button[data-vote]')) {
      if (!(option instanceof HTMLButtonElement)) continue;
      if (!option.dataset.vote) option.hidden = !vote;
      else option.setAttribute('aria-pressed', String(option === button && vote !== null));
    }
    if (box.dataset.live) {
      const url = new URL('/shelf', location.href);
      url.searchParams.set('v', String(Number(new URL(location.href).searchParams.get('v') || 0) + 1));
      url.hash = box.dataset.live;
      if (location.pathname + location.search === url.pathname + url.search) location.reload();
      else location.replace(url);
    }
  } catch {
    status.textContent = '保存结果未确认，请重试。';
  } finally {
    box.disabled = false;
  }
});
