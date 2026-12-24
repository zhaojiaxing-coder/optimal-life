export function setupChapters(completed: readonly string[]) {
  let doneIds: ReadonlySet<string> = new Set(completed);
  const chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-lp-basic]'));
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-lp-chapter]'));
  const contents = document.querySelector<HTMLDetailsElement>('[data-lp-contents]')!;
  const advanced = document.querySelector<HTMLDetailsElement>('[data-lp-advanced]')!;
  const stats = document.querySelector<HTMLElement>('[data-lp-basic-stats]')!;
  const basicFill = document.querySelector<HTMLElement>('[data-lp-basic-fill]');
  const basicBar = document.querySelector<HTMLElement>('[data-lp-basic-bar]');
  const compact = window.matchMedia('(max-width: 900px)');
  let userOpenedAdvanced = false;

  advanced.addEventListener('toggle', () => {
    if (advanced.open) userOpenedAdvanced = true;
  });

  function updateContents() {
    contents.open = !compact.matches && !document.documentElement.classList.contains('lp-watching');
  }

  function showChapter(firstLoad: boolean) {
    const hash = window.location.hash;
    const target = chapters.find((item) => '#' + item.id === hash);
    const destination = document.getElementById(hash.slice(1));
    const toAdvanced = destination && advanced.contains(destination);
    if (!firstLoad && !toAdvanced && hash && !target && hash !== '#basics') return;
    const current = firstLoad ? undefined : chapters.find((item) => !item.hidden);
    const selected = target ?? current ?? chapters.find((item) => !doneIds.has(item.id)) ?? chapters.at(-1);
    if (!selected) return;

    for (const chapter of chapters) chapter.hidden = chapter !== selected;
    for (const link of links) {
      if (link.hash === '#' + selected.id) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
    updateContents();
    if (toAdvanced) {
      const needsReveal = !advanced.open || firstLoad;
      advanced.open = true;
      userOpenedAdvanced = true;
      if (needsReveal) destination.scrollIntoView();
      return;
    }
    if (firstLoad || !userOpenedAdvanced) {
      advanced.open = false;
    }
    if (!firstLoad || target) {
      document.dispatchEvent(new Event('learning:chapter'));
      selected.querySelector('h2')?.focus({ preventScroll: true });
      const headingAnchor = target ?? document.getElementById('basics');
      headingAnchor?.scrollIntoView();
    }
  }

  // Keyboard shortcuts: Left/Right arrows flip basic chapters when not typing.
  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const active = document.activeElement;
    if (
      active &&
      (active.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"], [role="textbox"], pre[tabindex="0"]') ||
        (active instanceof HTMLElement && active.isContentEditable))
    ) {
      return;
    }
    if (document.querySelector('[data-lp-theme-popover][open]')) return;
    if (active && advanced.contains(active)) return;
    const currentIdx = chapters.findIndex((item) => !item.hidden);
    if (currentIdx < 0) return;
    const currentChapter = chapters[currentIdx]!;
    const chapterRect = currentChapter.getBoundingClientRect();
    // Never flip an off-screen basic chapter that has scrolled above the sticky bar.
    if (chapterRect.bottom <= 80) return;
    // If user is scrolled into or right at the top of the open advanced section, stay there.
    const advRect = advanced.open ? advanced.getBoundingClientRect() : null;
    if (advRect && advRect.top < window.innerHeight * 0.85 && !(active && currentChapter.contains(active))) {
      return;
    }
    const nextIdx = event.key === 'ArrowRight' ? currentIdx + 1 : currentIdx - 1;
    const nextChapter = chapters[nextIdx];
    if (!nextChapter) return;
    event.preventDefault();
    window.location.hash = '#' + nextChapter.id;
  });

  for (const label of document.querySelectorAll<HTMLElement>('.lp-basic-done')) {
    label.hidden = false;
  }
  showChapter(true);
  window.addEventListener('hashchange', () => showChapter(false));
  compact.addEventListener('change', updateContents);
  document.addEventListener('learning:layout', updateContents);
  contents.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) updateContents();
  });

  return (done: ReadonlySet<string>) => {
    doneIds = done;
    let count = 0;
    for (const link of links) {
      const isDone = done.has(link.hash.slice(1));
      if (isDone) count++;
      link.querySelector<HTMLElement>('.lp-complete-mark')!.hidden = !isDone;
    }
    stats.textContent = `已学 ${count} / ${chapters.length}`;
    if (basicFill) {
      const pct = chapters.length ? Math.round((count / chapters.length) * 100) : 0;
      basicFill.style.width = `${pct}%`;
    }
    if (basicBar) {
      basicBar.setAttribute('aria-valuenow', String(count));
    }
  };
}
