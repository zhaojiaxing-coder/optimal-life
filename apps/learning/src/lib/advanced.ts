// Progress controls the resume link. Only deliberate navigation changes the lesson in view.
export function setupAdvanced(completed: readonly string[]) {
  const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-lp-lesson-row]'));
  const modules = Array.from(document.querySelectorAll<HTMLElement>('[data-lp-week]'));
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-lp-topic-nav]'));
  const contents = document.querySelector<HTMLElement>('.lp-sidebar')!;
  const picker = document.querySelector<HTMLSelectElement>('[data-lp-topic-picker]')!;
  const toggle = document.querySelector<HTMLButtonElement>('[data-lp-focus-toggle]')!;
  const resume = document.querySelector<HTMLAnchorElement>('[data-lp-next-link]')!;

  let current = rows.find((row) => !completed.includes(row.dataset.lpLessonRow!)) ?? rows[0]!;
  let showAll = false;

  function renderSelection() {
    for (const row of rows) row.hidden = !showAll && row !== current;
    for (const mod of modules) {
      mod.hidden = !showAll && !mod.contains(current);
      const checkpoint = mod.querySelector<HTMLElement>('.lp-milestone')!;
      checkpoint.hidden = !showAll && mod.querySelector('[data-lp-lesson-row]:last-child') !== current;
    }
    picker.value = current.id;
    toggle.textContent = showAll ? '切换到逐节阅读' : '浏览全部知识点';
    for (const link of links) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
    const active = contents.querySelector<HTMLElement>('[aria-current="step"]');
    if (active && getComputedStyle(contents).position === 'sticky') {
      const top = active.getBoundingClientRect().top - contents.getBoundingClientRect().top;
      if (top < 0 || top + active.offsetHeight > contents.clientHeight) {
        contents.scrollTop += top - contents.clientHeight / 3;
      }
    }
  }

  function navigate() {
    const destination = document.getElementById(location.hash.slice(1));
    const target = destination?.matches('[data-lp-week]')
      ? destination.querySelector<HTMLElement>('[data-lp-lesson-row]')
      : rows.find((row) => row === destination);
    if (!target && destination?.id !== 'roadmap' && destination?.id !== 'overview') return;
    if (target) current = target;
    renderSelection();
    current.dispatchEvent(new Event('learning:topic', { bubbles: true }));
    if (target) current.querySelector('h4')?.focus({ preventScroll: true });
    destination?.scrollIntoView();
  }

  picker.hidden = false;
  toggle.hidden = false;
  picker.addEventListener('change', () => { location.hash = picker.value; });
  toggle.addEventListener('click', () => {
    showAll = !showAll;
    renderSelection();
  });
  window.addEventListener('hashchange', navigate);
  renderSelection();
  navigate();

  return (done: ReadonlySet<string>) => {
    const next = rows.find((row) => !done.has(row.dataset.lpLessonRow!));
    resume.href = next ? '#' + next.id : '#questions';
    resume.textContent = next
      ? '继续阅读 · ' + next.querySelector('.lp-lesson-title')?.textContent + ' →'
      : '开始复习题 →';
    for (const link of links) {
      link.querySelector<HTMLElement>('.lp-complete-mark')!.hidden = !done.has(link.dataset.lpTopicNav!);
    }
  };
}
