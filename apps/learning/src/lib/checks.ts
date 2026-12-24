// Interactive client-side checking for choice and output-prediction exercises.
function normalizeOutput(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

export function setupChecks() {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-lp-check]'));
  for (const card of cards) {
    const kind = card.dataset.lpCheckKind;
    const expected = card.dataset.lpCheckAnswer ?? '';
    const feedback = card.querySelector<HTMLElement>('[data-lp-check-feedback]');
    const details = card.querySelector<HTMLDetailsElement>('[data-lp-check-explain]');
    if (!feedback) continue;

    if (kind === 'choice') {
      const buttons = Array.from(card.querySelectorAll<HTMLButtonElement>('[data-lp-check-opt]'));
      for (const btn of buttons) {
        btn.hidden = false;
        btn.addEventListener('click', () => {
          const picked = btn.dataset.lpCheckOpt ?? '';
          const ok = picked === expected;
          for (const other of buttons) {
            other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
            other.classList.remove('is-correct', 'is-wrong');
          }
          btn.classList.add(ok ? 'is-correct' : 'is-wrong');
          card.dataset.lpCheckState = ok ? 'correct' : 'wrong';
          feedback.hidden = false;
          feedback.textContent = ok
            ? '回答正确，展开下方解析巩固一下原因。'
            : '还差一点，再对照代码里的执行顺序想想，或展开下方解析核对。';
          if (ok && details) details.open = true;
        });
      }
      const list = card.querySelector<HTMLElement>('[data-lp-check-options]');
      if (list) list.hidden = false;
      continue;
    }

    const form = card.querySelector<HTMLFormElement>('[data-lp-check-form]');
    const input = card.querySelector<HTMLTextAreaElement | HTMLInputElement>('[data-lp-check-input]');
    if (!form || !input) continue;
    form.hidden = false;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const actual = normalizeOutput(input.value);
      const target = normalizeOutput(expected);
      if (!actual) {
        feedback.hidden = false;
        card.dataset.lpCheckState = 'wrong';
        feedback.textContent = '先写下你预测的输出，再点击检查。';
        input.focus();
        return;
      }
      const ok = actual === target;
      card.dataset.lpCheckState = ok ? 'correct' : 'wrong';
      feedback.hidden = false;
      feedback.textContent = ok
        ? '预测完全一致！可以对照下方解析确认思路。'
        : `输出不一致。你写的是「${actual.replace(/\n/g, ' ↵ ')}」，预期是「${target.replace(/\n/g, ' ↵ ')}」。展开解析看看差在哪一步。`;
      if (details) details.open = true;
    });
  }
}
