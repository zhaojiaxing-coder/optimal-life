// Explicit clicks only. Keep failed submissions visible and retryable.
document.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-vote]');
  const box = button?.closest('[data-feedback]');
  if (!box || box.disabled) return;
  const status = box.querySelector('[role=status]');
  const vote = button.dataset.vote || null;
  box.disabled = true;
  status.textContent = '保存中…';
  try {
    const response = await fetch('/shelf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        digest: box.dataset.feedback,
        revision: Number(box.dataset.revision),
        vote,
      }),
    });
    if (!response.ok) {
      status.textContent =
        response.status === 409 ? '记录已有变化，请刷新后再选。' : '未保存，请稍后重试。';
      return;
    }
    box.dataset.revision = (await response.json()).revision;
    status.textContent = vote ? '已保存，推荐已更新。' : '已撤销反馈。';
    for (const option of box.querySelectorAll('button[data-vote]')) {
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
