import { el, getErrorMessage, safeHref, showToast, apiFetch } from './ui.js';
import { appendEvaluation } from './evaluation.js';

/** @type {Record<string, string>} */
export const VERDICT_LABEL = {
  try: '值得小范围试',
  watch: '继续观察',
  skip: '可跳过',
};

/** @type {Record<string, string>} */
const CATEGORY_LABEL = {
  ai_coding: 'AI 编程实践',
  tool_update: '工具更新',
  concept: '概念拆解',
  research: '研究进展',
  product: '产品动态',
};

/** @type {Record<string, string>} */
const EVIDENCE_LABEL = {
  independent_verified: '有独立复现或反例',
  official_demo_only: '仅官方演示（待独立验证）',
  community_claim: '社区主张（待实证）',
};

/** @type {Record<string, string>} */
const ROLE_LABEL = {
  original: '原始出处',
  counterexample: '独立反例',
  reproduction: '独立复现',
  release: '版本更新',
  repost: '社区讨论 / 转载',
};

/**
 * @param {import('./ui.js').RadarItem} item
 * @param {string} editionDate
 * @param {boolean} isFavorited
 * @param {import('./ui.js').CardActions} actions
 */
function favoriteButton(item, editionDate, isFavorited, { state, loadState }) {
  const favBtn = el('button', 'btn btn-sm', isFavorited ? '★ 已收藏' : '☆ 收藏');
  favBtn.type = 'button';
  favBtn.setAttribute('aria-pressed', isFavorited ? 'true' : 'false');
  favBtn.addEventListener('click', async () => {
    favBtn.disabled = true;
    try {
      if (isFavorited) {
        await apiFetch(`/api/favorites/${encodeURIComponent(item.itemId)}`, { method: 'DELETE' });
        showToast('已取消收藏（原期日报不受影响）');
      } else {
        await apiFetch('/api/favorites', {
          method: 'POST',
          body: JSON.stringify({ itemId: item.itemId, editionDate }),
        });
        showToast('已加入收藏');
      }
      await loadState(state.data?.selectedDate || undefined);
    } catch (err) {
      showToast(getErrorMessage(err));
    } finally {
      favBtn.disabled = false;
    }
  });
  return favBtn;
}

/**
 * @param {import('./ui.js').RadarItem} item
 * @param {string} editionDate
 * @param {boolean} isFavorited
 * @param {Record<string, string> | undefined} promptsMap
 * @param {import('./ui.js').CardActions} actions
 * @returns {HTMLElement}
 */
export function renderRadarCard(item, editionDate, isFavorited, promptsMap, actions) {
  const card = el('article', 'radar-card');
  card.dataset.itemId = item.itemId;

  const metaRow = el('div', 'card-meta-row');
  const badges = el('div', 'badges-group');
  badges.appendChild(el('span', `badge badge-verdict-${item.verdict}`, VERDICT_LABEL[item.verdict] || item.verdict));
  badges.appendChild(el('span', 'badge badge-neutral', CATEGORY_LABEL[item.category] || item.category));
  badges.appendChild(el('span', 'badge badge-evidence', EVIDENCE_LABEL[item.evidenceLevel] || item.evidenceLevel));
  badges.appendChild(el('span', 'muted-meta', `来源期次 ${editionDate}`));
  metaRow.appendChild(badges);

  const favBtn = favoriteButton(item, editionDate, isFavorited, actions);
  metaRow.appendChild(favBtn);
  card.appendChild(metaRow);

  card.appendChild(el('h3', 'card-title', item.titleZh));
  card.appendChild(el('p', 'muted-meta', `判断理由：${item.verdictReason}`));

  if (item.incrementalNote) {
    card.appendChild(el('div', 'incremental-callout', item.incrementalNote));
  }

  // Q1 & Q2: Workflow change & conditions
  const changeSec = el('div', 'card-section');
  changeSec.appendChild(el('h4', 'section-label', '变化与工作流影响'));
  changeSec.appendChild(el('p', 'card-text', item.workflowChange));
  changeSec.appendChild(el('p', 'source-meta', `适用条件：${item.applicableConditions}`));
  card.appendChild(changeSec);

  // Concept Primer if present
  if (item.conceptPrimer) {
    const cbox = el('div', 'concept-box');
    cbox.appendChild(el('h4', '', `概念边界 · ${item.conceptPrimer.concept}`));
    const cgrid = el('div', 'concept-grid');
    cgrid.appendChild(el('div', '', `解决的问题：${item.conceptPrimer.problemSolved}`));
    cgrid.appendChild(el('div', '', `现有替代做法：${item.conceptPrimer.currentPractice}`));
    cgrid.appendChild(el('div', '', `已知局限：${item.conceptPrimer.knownLimitations}`));
    cbox.appendChild(cgrid);
    card.appendChild(cbox);
  }

  // Facts vs Author Claims vs Editor Inference vs Limitations
  const evidenceSec = el('div', 'card-section');
  evidenceSec.appendChild(el('h4', 'section-label', '事实、观点与局限边界'));
  const factsList = el('ul', 'card-list');
  const sourceIndexById = new Map(item.sources.map((s, idx) => [s.sourceId, idx + 1]));
  for (const fact of item.facts) {
    const li = el('li', '', fact.text);
    const cites = (fact.sourceIds || [])
      .map((id) => (sourceIndexById.has(id) ? `[${sourceIndexById.get(id)}]` : ''))
      .filter(Boolean)
      .join('');
    if (cites) {
      li.appendChild(el('span', 'fact-cite', `可核实事实 ${cites}`));
    }
    factsList.appendChild(li);
  }
  evidenceSec.appendChild(factsList);

  if (item.authorClaims && item.authorClaims.length > 0) {
    evidenceSec.appendChild(el('p', 'source-meta', `作者 / 发布方观点：${item.authorClaims.join('；')}`));
  }
  evidenceSec.appendChild(el('p', 'source-meta', `编辑推断：${item.editorInference}`));
  if (item.limitationsAndFailures && item.limitationsAndFailures.length > 0) {
    evidenceSec.appendChild(
      el('p', 'source-meta', `局限与失败经验：${item.limitationsAndFailures.join('；')}`),
    );
  }
  card.appendChild(evidenceSec);

  // Provenance / Sources
  const srcSec = el('div', 'card-section');
  srcSec.appendChild(el('h4', 'section-label', `原始出处与反例溯源（${item.sources.length} 条）`));
  const srcUl = el('ul', 'sources-list');
  const extraSources = el('ul', 'sources-list');
  item.sources.forEach((src, idx) => {
    const li = el('li', 'source-item');
    const head = el('div', 'source-item-head');
    head.appendChild(el('span', 'fact-cite', `[${idx + 1}]`));
    const roleClass =
      src.role === 'counterexample'
        ? 'source-role source-role-counterexample'
        : src.role === 'reproduction'
          ? 'source-role source-role-reproduction'
          : 'source-role';
    head.appendChild(el('span', roleClass, ROLE_LABEL[src.role] || src.role));

    const link = el('a', '', src.title);
    link.href = safeHref(src.url);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    head.appendChild(link);
    li.appendChild(head);

    const pubText = src.publishedAt ? `发布 ${src.publishedAt.slice(0, 10)}` : '发布时间未标明';
    const timeText = src.updatedAt
      ? `${pubText} · 更新 ${src.updatedAt.slice(0, 10)}`
      : pubText;
    li.appendChild(
      el(
        'div',
        'source-meta',
        `${src.publisher} · 作者 ${src.author} · ${timeText} · ${src.language.toUpperCase()}`,
      ),
    );
    const hide = idx > 0 && (src.role === 'release' || src.role === 'repost');
    (hide ? extraSources : srcUl).appendChild(li);
  });
  srcSec.appendChild(srcUl);
  if (extraSources.childElementCount) {
    const details = el('details', 'source-meta');
    details.append(el('summary', '', `查看其余 ${extraSources.childElementCount} 条版本记录与转载`), extraSources);
    srcSec.appendChild(details);
  }
  card.appendChild(srcSec);
  if (!item.evaluationEligible) return card;

  appendEvaluation(card, item, editionDate, promptsMap, actions);
  return card;
}
