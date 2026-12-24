import { el, getErrorMessage, showToast, apiFetch } from './ui.js';
import { renderRadarCard, VERDICT_LABEL } from './card.js';

/** @type {import('./ui.js').RadarClientState} */
const state = {
  data: null,
  activeTab: 'edition',
  busyEvaluate: new Set(),
  busyGenerate: false,
  promptOpen: new Set(),
  baselines: new Map(),
  evalByItem: new Map(),
};

/** @type {import('./ui.js').CardActions} */
const cardActions = { state, loadState, renderAll };

const GENERATION_POLL_MS = 1800;
const MAX_POLL_RETRIES = 3;
/** @type {Array<[import('./ui.js').RadarClientState['activeTab'], string]>} */
const TABS = [
  ['edition', 'tab-edition'],
  ['favorites', 'tab-favorites'],
];
let stateRequest = 0;
let pollFailures = 0;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let refreshTimer;

/**
 * @param {string} id
 * @returns {HTMLElement | null}
 */
function resetPanel(id) {
  const node = document.getElementById(id);
  if (node) node.replaceChildren();
  return node;
}

/**
 * @param {boolean} disabled
 */
function setRefreshDisabled(disabled) {
  const refreshBtn = document.getElementById('refresh-btn');
  if (refreshBtn instanceof HTMLButtonElement) refreshBtn.disabled = disabled;
}

/**
 * @param {import('./ui.js').RadarStateData} a
 * @param {import('./ui.js').RadarStateData} b
 * @returns {boolean}
 */
function sameActiveSnapshot(a, b) {
  if (!a.activeRun || !b.activeRun) return false;
  if (a.activeRun.runId !== b.activeRun.runId) return false;
  if (a.activeRun.message !== b.activeRun.message) return false;
  if (a.selectedDate !== b.selectedDate) return false;
  const aFavIds = a.favorites.map((f) => f.itemId).sort().join(',');
  const bFavIds = b.favorites.map((f) => f.itemId).sort().join(',');
  return aFavIds === bFavIds;
}

/**
 * @param {string | undefined} date
 * @param {number} request
 */
function schedulePoll(date, request) {
  clearTimeout(refreshTimer);
  const delay = pollFailures > 0 ? GENERATION_POLL_MS * Math.min(2 ** pollFailures, 4) : GENERATION_POLL_MS;
  refreshTimer = setTimeout(() => {
    if (request !== stateRequest) return;
    loadState(date).catch((err) => {
      if (request !== stateRequest) return;
      pollFailures += 1;
      if (pollFailures < MAX_POLL_RETRIES) {
        showToast(`刷新进度失败（将重试）：${getErrorMessage(err)}`);
        schedulePoll(date, request);
      } else {
        setRefreshDisabled(false);
        showToast(`轮询状态连续失败，请点击「更新今日日报」或刷新页面重试：${getErrorMessage(err)}`);
      }
    });
  }, delay);
}

/**
 * @param {string} [date]
 */
async function loadState(date) {
  const request = ++stateRequest;
  clearTimeout(refreshTimer);
  const query = date ? `?date=${encodeURIComponent(date)}` : '';
  const data = /** @type {import('./ui.js').RadarStateData} */ (
    /** @type {unknown} */ (await apiFetch(`/api/state${query}`))
  );
  if (request !== stateRequest) return;
  pollFailures = 0;

  if (data.activeRun) {
    schedulePoll(date, request);
    if (state.data && sameActiveSnapshot(state.data, data)) return;
  }
  state.data = data;

  for (const rec of data.recentEvaluations || []) {
    if (!state.evalByItem.has(rec.itemId)) {
      state.evalByItem.set(rec.itemId, rec);
    }
  }
  renderAll();
}

function renderAll() {
  const data = state.data;
  if (!data) return;

  renderCapabilities(data.capabilities);
  renderStatusBanner(data);
  renderEditionHeader(data);
  renderArchiveSidebar(data);
  renderFavoritesSidebar(data);
  renderDiagnostics(data);
  renderItemsList(data);

  const favBadge = document.getElementById('fav-tab-count');
  if (favBadge) favBadge.textContent = String((data.favorites || []).length);

  for (const [tabKey, id] of TABS) {
    const tabEl = document.getElementById(id);
    if (!tabEl) continue;
    const isActive = state.activeTab === tabKey;
    tabEl.classList.toggle('is-active', isActive);
    tabEl.setAttribute('aria-selected', isActive ? 'true' : 'false');
  }
}

/**
 * @param {import('./ui.js').RadarCapabilities} cap
 */
function renderCapabilities(cap) {
  const container = cap ? resetPanel('capability-pills') : null;
  if (!container) return;
  container.appendChild(
    el('span', 'pill', cap.llmConfigured ? '模型筛选已启用' : '纯规则筛选模式'),
  );
  container.appendChild(
    el('span', 'pill', cap.codexAvailable ? '已检测到 Codex' : 'Codex 未检测到（可复制提示词）'),
  );
}

/**
 * @param {import('./ui.js').RadarStateData} data
 */
function renderStatusBanner(data) {
  setRefreshDisabled(state.busyGenerate || Boolean(data.activeRun));
  const banner = resetPanel('status-banner');
  if (!banner) return;
  banner.className = 'status-banner';

  if (state.busyGenerate || data.activeRun) {
    banner.classList.add('is-warn');
    banner.appendChild(
      el('strong', '', '正在抓取并筛选今日信源：'),
    );
    banner.appendChild(
      document.createTextNode((data.activeRun && data.activeRun.message) || '任务执行中，请稍候…'),
    );
    return;
  }

  const run = data.latestRun;
  if (!run) return;

  if (run.status === 'running') {
    banner.classList.add('is-warn');
    banner.appendChild(el('strong', '', '上次生成中断，可手动重试。'));
    return;
  }

  if (run.status === 'failed') {
    banner.classList.add('is-error');
    const title = el('strong', '', `巡检异常（${run.date}）：`);
    banner.appendChild(title);
    banner.appendChild(document.createTextNode(run.message));
    if (run.failedSources && run.failedSources.length > 0) {
      const detail = el(
        'div',
        'source-meta',
        `失败信源：${run.failedSources.map((s) => `${s.name}(${s.error || '失败'})`).join('；')}`,
      );
      banner.appendChild(detail);
    }
    return;
  }

  if (run.status === 'partial') {
    banner.classList.add('is-warn');
    banner.appendChild(el('strong', '', `部分信源失败（${run.date}）：`));
    banner.appendChild(document.createTextNode(run.message));
    return;
  }

  if (run.status === 'no_updates') {
    banner.classList.add('is-ok');
    banner.appendChild(el('strong', '', '今日无实质新增：'));
    banner.appendChild(document.createTextNode(run.message));
  }
}

/**
 * @param {import('./ui.js').RadarStateData} data
 */
function renderEditionHeader(data) {
  const box = resetPanel('edition-header');
  if (!box) return;

  if (state.activeTab === 'favorites') {
    box.appendChild(el('h2', 'edition-date-title', '我的收藏'));
    box.appendChild(
      el(
        'p',
        'edition-summary',
        '收藏与原期内容独立保存；切换往期或取消收藏都不会影响原始日报。',
      ),
    );
    return;
  }

  const edition = data.edition;
  if (!edition) {
    if (data.activeRun || state.busyGenerate) {
      box.appendChild(el('h2', 'edition-date-title', '正在准备今日日报'));
      box.appendChild(el('p', 'edition-summary', '生成完成后，这里会自动显示结果。'));
      return;
    }
    box.appendChild(el('h2', 'edition-date-title', '暂无可阅读日报'));
    box.appendChild(
      el(
        'p',
        'edition-summary',
        '点击右上角「更新今日日报」开始采集。',
      ),
    );
    return;
  }

  const top = el('div', 'edition-header-top');
  const titleText =
    edition.date === data.today
      ? `${edition.date} · 今日技术日报`
      : `${edition.date} · 往期日报`;
  top.appendChild(el('h2', 'edition-date-title', titleText));
  top.appendChild(
    el(
      'span',
      'muted-meta',
      `生成时间 ${new Date(edition.generatedAt).toLocaleString('zh-CN', { hour12: false })} · ${
        edition.mode === 'ai' ? 'AI 辅助筛选' : edition.mode === 'offline' ? '离线核验模式' : '纯规则筛选'
      }`,
    ),
  );
  box.appendChild(top);
  box.appendChild(el('p', 'edition-summary', edition.summaryNote));

  const stats = el('div', 'edition-stats');
  stats.appendChild(el('span', '', `入选条目：${edition.items.length} 条`));
  stats.appendChild(el('span', '', `${edition.stats.totalCandidates} 条候选 · 去重后 ${edition.stats.deduplicatedClusters} 个话题`));
  box.appendChild(stats);
}

/**
 * @param {import('./ui.js').RadarStateData} data
 */
function renderItemsList(data) {
  const container = resetPanel('items-container');
  if (!container) return;

  const favoriteIds = new Set((data.favorites || []).map((f) => f.itemId));

  if (state.activeTab === 'favorites') {
    const favorites = data.favorites || [];
    if (favorites.length === 0) {
      const empty = el('div', 'empty-state');
      empty.appendChild(el('p', '', '还没有收藏任何条目。阅读日报时点击「收藏」，即可跨期保留。'));
      container.appendChild(empty);
      return;
    }
    for (const fav of favorites) {
      container.appendChild(renderRadarCard(fav.item, fav.editionDate, true, data.evaluationPrompts, cardActions));
    }
    return;
  }

  const edition = data.edition;
  if (!edition || !edition.items || edition.items.length === 0) {
    return;
  }

  for (const item of edition.items) {
    container.appendChild(
      renderRadarCard(item, edition.date, favoriteIds.has(item.itemId), data.evaluationPrompts, cardActions),
    );
  }
}

/**
 * @param {import('./ui.js').RadarStateData} data
 */
function renderArchiveSidebar(data) {
  const count = document.getElementById('archive-count');
  const list = count ? resetPanel('archive-list') : null;
  if (!list || !count) return;
  const dates = data.dates || [];
  count.textContent = `${dates.length} 期`;

  if (dates.length === 0) {
    list.appendChild(el('span', 'muted-meta', '暂无往期归档'));
    return;
  }

  for (const d of dates) {
    const btn = el('button', 'archive-btn');
    btn.type = 'button';
    if (state.activeTab === 'edition' && data.selectedDate === d) {
      btn.classList.add('is-active');
    }
    btn.appendChild(el('span', '', d === data.today ? `${d}（今日）` : d));
    btn.appendChild(el('span', '', '查看'));
    btn.addEventListener('click', () => {
      state.activeTab = 'edition';
      loadState(d).catch((err) => {
        showToast(`加载往期失败：${getErrorMessage(err)}`);
      });
    });
    list.appendChild(btn);
  }
}

/**
 * @param {import('./ui.js').RadarStateData} data
 */
function renderFavoritesSidebar(data) {
  const count = document.getElementById('favorites-count');
  const list = count ? resetPanel('favorites-sidebar') : null;
  if (!list || !count) return;
  const favorites = data.favorites || [];
  count.textContent = `${favorites.length} 条`;

  if (favorites.length === 0) {
    list.appendChild(el('span', 'muted-meta', '暂无收藏条目'));
    return;
  }

  for (const fav of favorites.slice(0, 8)) {
    const row = el('div', 'fav-side-item');
    row.appendChild(el('span', 'fav-side-title', fav.item.titleZh));
    const meta = el('div', 'fav-side-meta');
    meta.appendChild(el('span', '', `${fav.editionDate} · ${VERDICT_LABEL[fav.item.verdict] || fav.item.verdict}`));
    const jump = el('button', 'btn btn-sm', '定位');
    jump.type = 'button';
    jump.addEventListener('click', () => {
      state.activeTab = 'favorites';
      renderAll();
      const target = document.querySelector(`[data-item-id="${CSS.escape(fav.itemId)}"]`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    meta.appendChild(jump);
    row.appendChild(meta);
    list.appendChild(row);
  }
}

/**
 * @param {import('./ui.js').RadarStateData} data
 */
function renderDiagnostics(data) {
  const panel = resetPanel('diagnostics-panel');
  if (!panel) return;

  const run = data.latestRun;
  if (!run) {
    panel.appendChild(el('span', 'muted-meta', '尚未执行抓取巡检。'));
    return;
  }
  if (run.searchQueries?.length) {
    panel.appendChild(el('p', 'muted-meta', `搜索词 · ${run.searchQueries.join(' / ')}`));
  }

  const okCount = (run.sourceResults || []).filter((s) => s.ok).length;
  const failCount = (run.failedSources || []).length;
  panel.appendChild(
    el('div', '', `${run.date} · 成功 ${okCount} 路 · 失败 ${failCount} 路`),
  );

  if (failCount > 0) {
    const ul = el('ul', 'diag-list');
    for (const s of run.failedSources) {
      ul.appendChild(el('li', '', `${s.name}：${s.error || '请求失败'}`));
    }
    panel.appendChild(ul);
  }
}

function bindEvents() {
  const refreshBtn = document.getElementById('refresh-btn');
  if (refreshBtn instanceof HTMLButtonElement) {
    refreshBtn.addEventListener('click', async () => {
      state.busyGenerate = true;
      refreshBtn.disabled = true;
      renderAll();
      try {
        const result = await apiFetch('/api/generate', {
          method: 'POST',
          body: JSON.stringify({}),
        });
        const run = /** @type {import('./ui.js').RunStatus | undefined} */ (result.run);
        if (run?.message) showToast(run.message);
      } catch (err) {
        const apiErr = /** @type {import('./ui.js').ApiError} */ (err);
        if (apiErr.status === 409) {
          showToast('已有更新任务正在运行中');
        } else {
          showToast(getErrorMessage(err));
        }
      } finally {
        state.busyGenerate = false;
        try {
          await loadState();
        } catch (err) {
          setRefreshDisabled(false);
          showToast(`刷新状态失败：${getErrorMessage(err)}`);
        } finally {
          if (!state.data?.activeRun) {
            setRefreshDisabled(false);
          }
        }
      }
    });
  }

  for (const [tabKey, id] of TABS) {
    document.getElementById(id)?.addEventListener('click', () => {
      state.activeTab = tabKey;
      renderAll();
    });
  }
}

bindEvents();
loadState().catch((err) => {
  setRefreshDisabled(false);
  showToast(`加载状态失败：${getErrorMessage(err)}`);
});
