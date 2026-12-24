import { active, labels, type Feedback, type Entry } from './preferences';

export function safe(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
export type View = { history: Feedback; now: number; live?: boolean };

export function controls(
  digest: string,
  e: Entry | undefined,
  now: number,
  anchor = '',
  undoOnly = false,
) {
  const selected = e && active(e, now) ? e.vote : null;
  return `<fieldset class="feedback" data-feedback="${safe(digest)}" data-revision="${e?.revision ?? 0}" data-live="${safe(anchor)}">
    <legend>读完觉得怎么样？</legend>
    ${
      undoOnly
        ? ''
        : Object.entries(labels)
            .map(
              ([value, label]) =>
                `<button type="button" data-vote="${value}" aria-pressed="${selected === value}">${label}</button>`,
            )
            .join(' ')
    }
    <button type="button" data-vote="" ${selected ? '' : 'hidden'}>撤销反馈</button>
    <span role="status">${selected ? '已记录「' + labels[selected] + '」，可改选或撤销。' : '只在本机调整选题推荐。'}</span>
    <noscript>启用脚本后可保存反馈。</noscript>
  </fieldset>`;
}
export function historyView(view: View, present: Set<string>) {
  const list = [...view.history.values()].filter((e) => active(e, view.now));
  const link = (e: Entry) =>
    present.has(e.digest)
      ? `<a href="#a${safe(e.digest)}">${safe(e.title)}</a>`
      : safe(e.title) + '（原版本已移出书架）';
  const saved = list.filter((e) => e.vote === 'save');
  return `<details id="saved"><summary>希望多看的选题 · ${saved.length}</summary>
    ${saved.length ? '<ul>' + saved.map((e) => `<li>${link(e)}</li>`).join('') + '</ul>' : '在文章下选择「多看这类选题」，即可在这里回看。改选后从这里移除，不影响书房收藏。'}</details>
    <details id="history"><summary>我的反馈 · ${list.length}</summary>
    <p>每篇保留一次选择。已反馈的文章留在目录里。正面反馈会提升同方向、相近选题或类似讲解方式的优先级。内容太浅会优先选论据充分的文章。「已经知道」和「暂时不感兴趣」会让相近选题退出先读区 30 天，前者到期后仍减少重复，后者自动失效。</p>
    <p>反馈仅保存在本机。对其他文章的影响约每 90 天减半，最多加减 12。初审分和核实要求不变。</p>
    <ul>${list
      .map(
        (e) => `<li><small>${labels[e.vote!]} · ${safe(e.topic)}</small>　${link(e)}
    ${view.live && !present.has(e.digest) ? `<fieldset class="feedback" data-live="history" data-feedback="${safe(e.digest)}" data-revision="${e.revision}"><button type="button" data-vote="">撤销反馈</button><span role="status"></span></fieldset>` : ''}</li>`,
      )
      .join('')}</ul></details>`;
}
