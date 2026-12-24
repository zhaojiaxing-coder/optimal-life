// Lightweight client-side search across basic lessons, advanced topics, and questions.
const MAX_VISIBLE_RESULTS = 12;

export function setupSearch() {
  const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('[data-lp-search]'));
  if (inputs.length === 0) return;

  type IndexItem = {
    kind: '入门' | '进阶' | '题目';
    label: string;
    href: string;
    haystack: string;
  };

  const items: IndexItem[] = [];
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lp-chapter]')) {
    const label = link.textContent?.replace(/已学/g, '').trim() ?? '';
    const article = document.getElementById(link.hash.slice(1));
    const question = article?.querySelector('.lp-question')?.textContent ?? '';
    items.push({
      kind: '入门',
      label,
      href: link.hash,
      haystack: `${label} ${question}`.toLowerCase(),
    });
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lp-topic-nav]')) {
    const id = link.dataset.lpTopicNav ?? '';
    const row = document.getElementById(`lesson-${id}`);
    const code = row?.querySelector('.lp-chapter-number')?.textContent?.split('/')[0]?.trim() ?? '';
    const title = row?.querySelector('.lp-lesson-title')?.textContent?.trim() ?? link.textContent?.trim() ?? '';
    const problem = row?.querySelector('.lp-question')?.textContent ?? '';
    const label = code ? `${code} ${title}` : title;
    items.push({
      kind: '进阶',
      label,
      href: `#lesson-${id}`,
      haystack: `${label} ${problem}`.toLowerCase(),
    });
  }
  for (const card of document.querySelectorAll<HTMLElement>('[data-lp-q-card]')) {
    const qid = card.dataset.lpQCard ?? '';
    const prompt = card.querySelector('.lp-q-prompt')?.textContent?.trim().slice(0, 72) ?? '';
    items.push({
      kind: '题目',
      label: `${qid} · ${prompt}${prompt.length >= 72 ? '…' : ''}`,
      href: `#question-${qid}`,
      haystack: `${qid} ${card.querySelector('.lp-q-prompt')?.textContent ?? ''}`.toLowerCase(),
    });
  }

  inputs.forEach((input, index) => {
    const wrap = input.closest<HTMLElement>('[data-lp-search-wrap]');
    const resultsEl = wrap?.querySelector<HTMLElement>('[data-lp-search-results]');
    if (!wrap || !resultsEl) return;
    wrap.removeAttribute('hidden');

    const listboxId = `lp-search-listbox-${index}`;
    const listEl = document.createElement('ul');
    listEl.id = listboxId;
    listEl.setAttribute('role', 'listbox');
    listEl.setAttribute('aria-label', '搜索结果');
    listEl.hidden = true;

    const noteEl = document.createElement('p');
    noteEl.hidden = true;

    const statusEl = document.createElement('p');
    statusEl.className = 'lp-sr-only';
    statusEl.setAttribute('role', 'status');
    statusEl.dataset.lpSearchStatus = '';

    resultsEl.append(listEl, noteEl);
    wrap.append(statusEl);

    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', listboxId);
    input.setAttribute('aria-expanded', 'false');

    const closeResults = (clearInput: boolean) => {
      if (clearInput) input.value = '';
      resultsEl.hidden = true;
      listEl.hidden = true;
      noteEl.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      if (clearInput) statusEl.textContent = '';
    };

    const getOptionLinks = () =>
      Array.from(listEl.querySelectorAll<HTMLAnchorElement>('a[role="option"]'));

    const updateSelectedOption = (activeEl: Element | null) => {
      for (const opt of getOptionLinks()) {
        opt.setAttribute('aria-selected', opt === activeEl ? 'true' : 'false');
      }
    };

    const render = () => {
      const q = input.value.trim().toLowerCase();
      listEl.replaceChildren();
      noteEl.hidden = true;
      if (!q) {
        closeResults(false);
        statusEl.textContent = '';
        return;
      }
      const allMatches = items.filter((item) => item.haystack.includes(q));
      const matches = allMatches.slice(0, MAX_VISIBLE_RESULTS);
      resultsEl.hidden = false;
      input.setAttribute('aria-expanded', 'true');

      if (allMatches.length === 0) {
        listEl.hidden = true;
        noteEl.className = 'lp-search-empty';
        noteEl.textContent = '没有找到匹配的章节或题目。';
        noteEl.hidden = false;
        statusEl.textContent = '没有找到匹配的章节或题目。';
        return;
      }

      listEl.hidden = false;
      for (const item of matches) {
        const li = document.createElement('li');
        li.setAttribute('role', 'none');
        const a = document.createElement('a');
        a.href = item.href;
        a.setAttribute('role', 'option');
        a.setAttribute('aria-selected', 'false');
        const badge = document.createElement('span');
        badge.className = 'lp-search-kind';
        badge.textContent = item.kind;
        const text = document.createElement('span');
        text.textContent = item.label;
        a.append(badge, text);
        a.addEventListener('focus', () => updateSelectedOption(a));
        a.addEventListener('click', () => {
          closeResults(true);
          if (item.kind === '进阶' || item.kind === '题目') {
            const adv = document.querySelector<HTMLDetailsElement>('[data-lp-advanced]');
            if (adv) adv.open = true;
          }
          if (item.kind === '题目') {
            const card = document.getElementById(item.href.slice(1));
            if (card?.hidden) {
              document.dispatchEvent(new Event('learning:reset-filters'));
            }
          }
        });
        li.append(a);
        listEl.append(li);
      }

      const remaining = allMatches.length - matches.length;
      if (remaining > 0) {
        noteEl.className = 'lp-search-empty lp-search-more';
        noteEl.textContent = `还有 ${remaining} 条匹配，请输入更精确的关键词。`;
        noteEl.hidden = false;
        statusEl.textContent = `找到 ${allMatches.length} 条匹配，显示前 ${matches.length} 条。`;
      } else {
        statusEl.textContent = `找到 ${allMatches.length} 条匹配。`;
      }
    };

    input.addEventListener('input', render);
    wrap.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeResults(true);
        input.focus();
        return;
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const options = getOptionLinks();
      if (resultsEl.hidden || options.length === 0) return;
      event.preventDefault();
      const currentIdx = options.indexOf(document.activeElement as HTMLAnchorElement);
      if (event.key === 'ArrowDown') {
        const next = currentIdx < 0 ? options[0] : options[(currentIdx + 1) % options.length];
        next?.focus();
      } else {
        const prev = currentIdx <= 0 ? input : options[currentIdx - 1];
        prev?.focus();
        if (prev === input) updateSelectedOption(null);
      }
    });

    document.addEventListener('click', (event) => {
      if (!resultsEl.hidden && event.target instanceof Node && !wrap.contains(event.target)) {
        closeResults(false);
      }
    });
  });
}
