import { el, getErrorMessage, showToast, apiFetch } from './ui.js';
import { withBaseline, MAX_BASELINE_LENGTH } from './baseline.js';

/**
 * @param {HTMLElement} card
 * @param {import('./ui.js').RadarItem} item
 * @param {string} editionDate
 * @param {Record<string, string> | undefined} promptsMap
 * @param {import('./ui.js').CardActions} actions
 */
export function appendEvaluation(card, item, editionDate, promptsMap, { state, renderAll }) {
  // On-demand Evaluation Actions (never auto-invoked)
  const actions = el('div', 'card-actions');
  const promptText = (promptsMap && promptsMap[item.itemId]) || '';
  const context = el('details', 'baseline-details');
  context.appendChild(el('summary', '', '补充我的现有做法（可选）'));
  context.appendChild(el('p', 'source-meta', '只写非敏感流程。点击评估后，内容会交给 Codex 并保存在本机评估记录中。'));
  const baseline = el('textarea', 'baseline prompt-preview');
  baseline.setAttribute('aria-label', '我的现有做法');
  baseline.placeholder = '例如，先让 Agent 写回归测试，确认失败后再修复。';
  baseline.rows = 2;
  baseline.maxLength = MAX_BASELINE_LENGTH;
  baseline.value = state.baselines.get(item.itemId) || '';
  baseline.disabled = state.busyEvaluate.has(item.itemId);
  context.open = Boolean(baseline.value);
  const currentPrompt = () => withBaseline(promptText, baseline.value);
  baseline.addEventListener('input', () => {
    state.baselines.set(item.itemId, baseline.value);
    const preview = card.querySelector('.eval-panel .prompt-preview');
    if (preview instanceof HTMLTextAreaElement) preview.value = currentPrompt();
  });
  context.appendChild(baseline);
  card.appendChild(context);

  const evalBtn = el(
    'button',
    'btn btn-accent btn-sm',
    state.busyEvaluate.has(item.itemId) ? '正在只读评估…' : '让我的 Agent 评估',
  );
  evalBtn.type = 'button';
  evalBtn.disabled = state.busyEvaluate.has(item.itemId);
  evalBtn.addEventListener('click', async () => {
    state.busyEvaluate.add(item.itemId);
    renderAll();
    try {
      const res = await apiFetch('/api/evaluate', {
        method: 'POST',
        body: JSON.stringify({ itemId: item.itemId, editionDate, baseline: baseline.value }),
      });
      const evaluation = /** @type {import('./ui.js').EvaluationRecord | undefined} */ (res.evaluation);
      if (evaluation) {
        state.evalByItem.set(item.itemId, evaluation);
        if (evaluation.status === 'completed') {
          showToast('本地 Codex 只读评估已完成');
        } else {
          showToast(evaluation.error || '本地 Agent 评估未完成');
        }
      }
    } catch (err) {
      showToast(getErrorMessage(err));
    } finally {
      state.busyEvaluate.delete(item.itemId);
      renderAll();
    }
  });
  actions.appendChild(evalBtn);

  const copyBtn = el('button', 'btn btn-sm', '复制评估提示词');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', async () => {
    if (!promptText) {
      showToast('提示词不可用');
      return;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(currentPrompt());
        showToast('已复制评估提示词（与 Agent 评估任务文本一致）');
      } else {
        state.promptOpen.add(item.itemId);
        renderAll();
        showToast('已展开提示词文本框，请直接全选复制');
      }
    } catch {
      state.promptOpen.add(item.itemId);
      renderAll();
      showToast('剪贴板受限，已展开提示词供手动复制');
    }
  });
  actions.appendChild(copyBtn);

  const togglePromptBtn = el(
    'button',
    'btn btn-sm',
    state.promptOpen.has(item.itemId) ? '收起提示词' : '查看提示词',
  );
  togglePromptBtn.type = 'button';
  togglePromptBtn.addEventListener('click', () => {
    if (state.promptOpen.has(item.itemId)) state.promptOpen.delete(item.itemId);
    else state.promptOpen.add(item.itemId);
    renderAll();
  });
  actions.appendChild(togglePromptBtn);
  card.appendChild(actions);

  const evalRecord = state.evalByItem.get(item.itemId);
  if (evalRecord || state.promptOpen.has(item.itemId)) {
    const evalBox = el('div', 'eval-panel');
    if (evalRecord) {
      const statusText =
        evalRecord.status === 'completed'
          ? `只读评估完成（${evalRecord.agent} · ${Math.round(evalRecord.durationMs / 1000)}s）`
          : `评估反馈（${evalRecord.status}）`;
      evalBox.appendChild(el('strong', '', statusText));
      if (evalRecord.output) {
        evalBox.appendChild(el('pre', 'eval-output', evalRecord.output));
      } else if (evalRecord.error) {
        evalBox.appendChild(el('p', 'card-text', evalRecord.error));
      }
    }
    if (state.promptOpen.has(item.itemId) && promptText) {
      evalBox.appendChild(el('div', 'source-meta', '统一评估任务文本（可复制交给任意 Agent）：'));
      const ta = el('textarea', 'prompt-preview');
      ta.rows = 6;
      ta.readOnly = true;
      ta.value = currentPrompt();
      ta.setAttribute('aria-label', '评估提示词文本');
      evalBox.appendChild(ta);
    }
    card.appendChild(evalBox);
  }
}
