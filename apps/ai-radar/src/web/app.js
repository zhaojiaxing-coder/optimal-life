import { el, showToast, apiFetch } from './ui.js';
import { renderRadarCard, VERDICT_LABEL } from './card.js';

const state = {
  data: null,
  activeTab: 'edition',
  busyEvaluate: new Set(),
  busyGenerate: false,
  promptOpen: new Set(),
  baselines: new Map(),
  evalByItem: new Map(),
};

const cardActions = { state, loadState, renderAll };

const GENERATION_POLL_MS = 1800;
let stateRequest = 0;
let refreshTimer;

async function loadState(date) {
  const request = ++stateRequest;
  clearTimeout(refreshTimer);
  const query = date ? `?date=${encodeURIComponent(date)}` : '';
  const data = await apiFetch(`/api/state${query}`);
  if (request !== stateRequest) return;
  if (data.activeRun) {
    refreshTimer = setTimeout(() => {
      loadState(date).catch(err => {
        document.getElementById('refresh-btn').disabled = false;
        showToast(err.message);
      });
    }, GENERATION_POLL_MS);
    if (state.data?.activeRun && state.data.selectedDate === data.selectedDate &&
        state.data.favorites.length === data.favorites.length) return;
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

  const tabEdition = document.getElementById('tab-edition');
  const tabFav = document.getElementById('tab-favorites');
  if (tabEdition && tabFav) {
    tabEdition.classList.toggle('is-active', state.activeTab === 'edition');
    tabEdition.setAttribute('aria-selected', state.activeTab === 'edition' ? 'true' : 'false');
    tabFav.classList.toggle('is-active', state.activeTab === 'favorites');
    tabFav.setAttribute('aria-selected', state.activeTab === 'favorites' ? 'true' : 'false');
  }
}

function renderCapabilities(cap) {
  const container = document.getElementById('capability-pills');
  if (!container || !cap) return;
  container.replaceChildren();
  container.appendChild(
    el('span', 'pill', cap.llmConfigured ? '模型筛选已启用' : '纯规则筛选模式'),
  );
  container.appendChild(
    el('span', 'pill', cap.codexAvailable ? '已检测到 Codex' : 'Codex 未检测到（可复制提示词）'),
  );
}

function renderStatusBanner(data) {
  document.getElementById('refresh-btn').disabled = state.busyGenerate || Boolean(data.activeRun);
  const banner = document.getElementById('status-banner');
  if (!banner) return;
  banner.replaceChildren();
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

function renderEditionHeader(data) {
  const box = document.getElementById('edition-header');
  if (!box) return;
  box.replaceChildren();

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
      `生成时间 ${new Date(edition.generatedAt).toLocaleString('zh-CN', {hour12: false})} · ${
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

function renderItemsList(data) {
  const container = document.getElementById('items-container');
  if (!container) return;
  container.replaceChildren();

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

function renderArchiveSidebar(data) {
  const list = document.getElementById('archive-list');
  const count = document.getElementById('archive-count');
  if (!list || !count) return;
  list.replaceChildren();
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
      void loadState(d);
    });
    list.appendChild(btn);
  }
}

function renderFavoritesSidebar(data) {
  const list = document.getElementById('favorites-sidebar');
  const count = document.getElementById('favorites-count');
  if (!list || !count) return;
  list.replaceChildren();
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

function renderDiagnostics(data) {
  const panel = document.getElementById('diagnostics-panel');
  if (!panel) return;
  panel.replaceChildren();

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
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      state.busyGenerate = true;
      refreshBtn.disabled = true;
      renderAll();
      try {
        const result = await apiFetch('/api/generate', {
          method: 'POST',
          body: JSON.stringify({}),
        });
        showToast(result.run.message);
      } catch (err) {
        if (err.status === 409) {
          showToast('已有更新任务正在运行中');
        } else {
          showToast(err.message);
        }
      } finally {
        state.busyGenerate = false;
        refreshBtn.disabled = false;
        await loadState();
      }
    });
  }

  const tabEdition = document.getElementById('tab-edition');
  const tabFav = document.getElementById('tab-favorites');
  if (tabEdition && tabFav) {
    tabEdition.addEventListener('click', () => {
      state.activeTab = 'edition';
      renderAll();
    });
    tabFav.addEventListener('click', () => {
      state.activeTab = 'favorites';
      renderAll();
    });
  }
}

bindEvents();
void loadState().catch((err) => {
  showToast(`加载状态失败：${err.message}`);
});
