import { setupAdvanced } from './advanced';
import { setupChapters } from './chapters';
import {
  clearProgress,
  computeStats,
  emptyProgress,
  loadProgress,
  safeGetLocalStorage,
  updateAndSaveProgress,
  type LearningProgress,
  type ProgressMutation,
} from './progress';

export function setupCourseController(): void {
  const rootEl = document.querySelector('[data-lp-root]');
  if (!(rootEl instanceof HTMLElement)) return;

  const storageKey = rootEl.dataset.storageKey ?? '';
  const courseName = rootEl.dataset.courseName ?? '当前课程';
  if (!storageKey) return;

  const alertEl = document.querySelector<HTMLElement>('[data-lp-storage-alert]');
  const statusEl = document.querySelector<HTMLElement>('[data-lp-status]');
  const lessonStatsEl = document.querySelector<HTMLElement>('[data-lp-lesson-stats]');
  const questionStatsEl = document.querySelector<HTMLElement>('[data-lp-question-stats]');
  const lessonBarEl = document.querySelector<HTMLElement>('[data-lp-lesson-bar]');
  const lessonFillEl = document.querySelector<HTMLElement>('[data-lp-lesson-fill]');
  const questionBarEl = document.querySelector<HTMLElement>('[data-lp-question-bar]');
  const questionFillEl = document.querySelector<HTMLElement>('[data-lp-question-fill]');
  const clearBtn = document.querySelector<HTMLButtonElement>('[data-lp-clear]');
  const expandAllBtn = document.querySelector<HTMLButtonElement>('[data-lp-expand-all]');
  const qCountEl = document.querySelector<HTMLElement>('[data-lp-q-count]');
  const qEmptyEl = document.querySelector<HTMLElement>('[data-lp-q-empty]');
  const copyButtons = document.querySelectorAll<HTMLButtonElement>('[data-lp-copy-task], [data-lp-copy-code]');

  const basicInputs = Array.from(
    document.querySelectorAll<HTMLInputElement>('[data-lp-basic-done]'),
  );
  const lessonInputs = Array.from(
    document.querySelectorAll<HTMLInputElement>('[data-lp-lesson]'),
  );
  const questionButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-lp-question]'),
  );
  const questionCards = Array.from(
    document.querySelectorAll<HTMLElement>('[data-lp-q-card]'),
  );
  const questionGroups = Array.from(
    document.querySelectorAll<HTMLElement>('[data-lp-q-group]'),
  );
  const questionDetails = Array.from(
    document.querySelectorAll<HTMLDetailsElement>('[data-lp-q-details]'),
  );
  const proficiencyChips = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-lp-proficiency]'),
  );
  const contextChips = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-lp-context]'),
  );
  const stateChips = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-lp-state]'),
  );
  const jumpLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-lp-jump-question]'),
  );

  const lessonIds = lessonInputs
    .map((el) => el.dataset.lpLesson ?? '')
    .filter(Boolean);
  const questionIds = questionButtons
    .map((el) => el.dataset.lpQuestion ?? '')
    .filter(Boolean);
  const validLessonIds = new Set([...lessonIds, ...basicInputs.map((el) => el.dataset.lpBasicDone!)]);

  const validQuestionIds = new Set(questionIds);

  const topicCodeById = new Map<string, string>();
  const moduleLessonMap = new Map<string, string[]>();
  for (const input of lessonInputs) {
    const moduleId = input.dataset.lpWeekId ?? '';
    const lessonId = input.dataset.lpLesson ?? '';
    const code = input.dataset.lpTopicCode ?? lessonId;
    if (!moduleId || !lessonId) continue;
    topicCodeById.set(lessonId, code);
    const list = moduleLessonMap.get(moduleId) ?? [];
    list.push(lessonId);
    moduleLessonMap.set(moduleId, list);
  }

  const storage = safeGetLocalStorage();
  const loaded = loadProgress(storage, storageKey, validLessonIds, validQuestionIds);
  let progress: LearningProgress = loaded.progress;
  const renderAdvanced = setupAdvanced(progress.completedLessons);
  const renderChapters = setupChapters(progress.completedLessons);
  let isCorrupt = loaded.corrupt;
  let corruptMessage = loaded.corrupt ? loaded.storageError : null;
  let activeProficiency = '';
  let activeContext = '';
  let activeState: 'all' | 'todo' | 'mastered' = 'all';
  let mutationQueue: Promise<void> = Promise.resolve();

  function showAlert(message: string | null) {
    if (!alertEl) return;
    if (message) {
      alertEl.textContent = message;
      alertEl.hidden = false;
    } else {
      alertEl.textContent = '';
      alertEl.hidden = true;
    }
  }

  function announce(message: string) {
    if (!statusEl) return;
    statusEl.textContent = message;
  }

  function questionCountText(visibleCount: number): string {
    return `当前显示 ${visibleCount} / ${questionIds.length} 题`;
  }

  async function copyTask(text: string): Promise<boolean> {
    try {
      if (!navigator.clipboard?.writeText) return false;
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  function withProgressLock<T>(task: () => T): Promise<T> {
    const lockManager = typeof navigator === 'undefined' ? undefined : navigator.locks;
    if (lockManager) {
      return lockManager.request(`ol-learning-progress:${storageKey}`, task);
    }
    return Promise.resolve(task());
  }

  function updateMeter(
    statsEl: HTMLElement | null,
    barEl: HTMLElement | null,
    fillEl: HTMLElement | null,
    stats: { done: number; total: number; percent: number },
    unit: string,
  ) {
    if (statsEl) statsEl.textContent = `${stats.done} / ${stats.total} ${unit}（${stats.percent}%）`;
    if (barEl) barEl.setAttribute('aria-valuenow', String(stats.done));
    if (fillEl) fillEl.style.width = `${stats.percent}%`;
  }

  const chipGroups = [
    {
      chips: proficiencyChips,
      read: (el: HTMLButtonElement) => el.dataset.lpProficiency ?? '',
      current: () => activeProficiency,
      apply: (value: string) => { activeProficiency = value; },
    },
    {
      chips: contextChips,
      read: (el: HTMLButtonElement) => el.dataset.lpContext ?? '',
      current: () => activeContext,
      apply: (value: string) => { activeContext = value; },
    },
    {
      chips: stateChips,
      read: (el: HTMLButtonElement) => el.dataset.lpState ?? 'all',
      current: () => activeState,
      apply: (value: string) => {
        activeState = value === 'todo' || value === 'mastered' ? value : 'all';
      },
    },
  ];

  function syncExpandAllButton() {
    if (!expandAllBtn) return;
    const visibleDetails = questionCards
      .filter((card) => !card.hidden)
      .map((card) => card.querySelector<HTMLDetailsElement>('[data-lp-q-details]'))
      .filter((el): el is HTMLDetailsElement => el instanceof HTMLDetailsElement);
    const allOpen = visibleDetails.length > 0 && visibleDetails.every((d) => d.open);
    expandAllBtn.dataset.expanded = allOpen ? 'true' : 'false';
    expandAllBtn.textContent = allOpen ? '收起全部答案' : '展开全部答案';
  }

  function renderFilters(announceCount = false): number {
    const masteredSet = new Set(progress.masteredQuestions);
    let visibleCount = 0;
    const groupVisible = new Map<string, number>();

    for (const card of questionCards) {
      const qid = card.dataset.lpQCard ?? '';
      const proficiency = card.dataset.lpQProficiency ?? '';
      const contexts = (card.dataset.lpQContexts ?? '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      const groupId = card.dataset.lpQGroupId ?? '';
      const isMastered = masteredSet.has(qid);

      const profOk = !activeProficiency || proficiency === activeProficiency;
      const ctxOk = !activeContext || contexts.includes(activeContext);
      const stateOk =
        activeState === 'all' ||
        (activeState === 'mastered' && isMastered) ||
        (activeState === 'todo' && !isMastered);

      const show = profOk && ctxOk && stateOk;
      card.hidden = !show;
      if (show) {
        visibleCount += 1;
        groupVisible.set(groupId, (groupVisible.get(groupId) ?? 0) + 1);
      }
    }

    for (const group of questionGroups) {
      const groupId = group.dataset.lpQGroup ?? '';
      group.hidden = (groupVisible.get(groupId) ?? 0) === 0;
    }

    for (const group of chipGroups) {
      const current = group.current();
      for (const chip of group.chips) {
        chip.setAttribute('aria-pressed', group.read(chip) === current ? 'true' : 'false');
      }
    }

    if (qCountEl) {
      qCountEl.textContent = questionCountText(visibleCount);
    }
    if (qEmptyEl) {
      qEmptyEl.hidden = visibleCount > 0;
    }
    if (announceCount) {
      announce(`已筛选，${questionCountText(visibleCount)}。`);
    }
    syncExpandAllButton();
    return visibleCount;
  }

  function renderProgress() {
    const doneSet = new Set(progress.completedLessons);
    const masteredSet = new Set(progress.masteredQuestions);

    renderChapters(doneSet);
    for (const input of basicInputs) {
      input.checked = doneSet.has(input.dataset.lpBasicDone!);
    }
    for (const input of lessonInputs) {
      const id = input.dataset.lpLesson ?? '';
      const checked = doneSet.has(id);
      input.checked = checked;
      const row = input.closest('[data-lp-lesson-row]');
      if (row) row.classList.toggle('is-done', checked);
    }

    for (const btn of questionButtons) {
      const id = btn.dataset.lpQuestion ?? '';
      const mastered = masteredSet.has(id);
      btn.setAttribute('aria-pressed', mastered ? 'true' : 'false');
      btn.setAttribute(
        'aria-label',
        mastered ? `已掌握（${id}），点击取消` : `标为已掌握（${id}）`,
      );
      const labelSpan = btn.querySelector('[data-lp-master-label]');
      if (labelSpan) labelSpan.textContent = mastered ? '已掌握' : '标为已掌握';
      const card = btn.closest('[data-lp-q-card]');
      if (card) card.classList.toggle('is-mastered', mastered);
    }

    updateMeter(lessonStatsEl, lessonBarEl, lessonFillEl, computeStats(lessonIds, doneSet), '项');
    updateMeter(questionStatsEl, questionBarEl, questionFillEl, computeStats(questionIds, masteredSet), '题');

    for (const [moduleId, mLessons] of moduleLessonMap.entries()) {
      const stats = computeStats(mLessons, doneSet);
      const weekEl = document.querySelector(`[data-lp-week-progress="${moduleId}"]`);
      const sideEl = document.querySelector(`[data-lp-side-week="${moduleId}"]`);
      const text = `${stats.done} / ${stats.total} 项`;
      if (weekEl) weekEl.textContent = text;
      if (sideEl) sideEl.textContent = text;
    }

    renderAdvanced(doneSet);
    renderFilters();
  }

  async function applyAndPersist(mutation: ProgressMutation, message: string) {
    const result = await withProgressLock(() =>
      updateAndSaveProgress(
        storage,
        storageKey,
        progress,
        isCorrupt,
        mutation,
        validLessonIds,
        validQuestionIds,
      ),
    );
    progress = result.progress;
    isCorrupt = result.corrupt;
    if (result.corrupt && result.error) corruptMessage = result.error;
    if (result.ok) corruptMessage = null;
    renderProgress();
    if (!result.ok) {
      showAlert(result.error);
      announce(
        result.corrupt
          ? `${message}（本机进度已损坏，未覆盖原数据）`
          : `${message}（未能写入本机存储）`,
      );
    } else {
      showAlert(null);
      announce(message);
    }
  }

  function enqueueMutation(factory: () => { mutation: ProgressMutation; message: string }) {
    mutationQueue = mutationQueue
      .then(async () => {
        const next = factory();
        await applyAndPersist(next.mutation, next.message);
      })
      .catch((error) => {
        console.warn('保存学习进度失败：', error);
        showAlert('保存学习进度时发生异常，请重试或检查浏览器存储权限。');
        announce('保存学习进度失败，本次操作可能未保存。');
      });
  }

  showAlert(loaded.storageError);
  renderProgress();

  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    if (event.key === storageKey && event.newValue === null) {
      if (isCorrupt) {
        showAlert(corruptMessage);
        return;
      }
      progress = emptyProgress();
      isCorrupt = false;
      corruptMessage = null;
      showAlert(null);
      renderProgress();
      return;
    }
    if (isCorrupt) {
      showAlert(corruptMessage);
      return;
    }
    const synced = loadProgress(storage, storageKey, validLessonIds, validQuestionIds);
    if (synced.corrupt) {
      isCorrupt = true;
      corruptMessage = synced.storageError;
      showAlert(corruptMessage);
      renderProgress();
      return;
    }
    progress = synced.progress;
    isCorrupt = false;
    corruptMessage = null;
    showAlert(synced.storageError);
    renderProgress();
  });

  for (const input of [...basicInputs, ...lessonInputs]) {
    input.addEventListener('change', () => {
      const id = input.dataset.lpLesson ?? input.dataset.lpBasicDone ?? '';
      if (!validLessonIds.has(id)) return;
      const isNowDone = input.checked;
      const code = topicCodeById.get(id) ?? input.closest('article')?.querySelector('h2')?.textContent ?? id;
      enqueueMutation(() => ({
        mutation: { kind: 'lesson', id, active: isNowDone },
        message: isNowDone
          ? `已标记 ${code} 完成。`
          : `已取消 ${code} 完成标记。`,
      }));
    });
  }

  for (const button of copyButtons) {
    const originalLabel = button.textContent;
    let timer: number | undefined;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const text = button.dataset.lpCopyTask ?? button.closest('figure')?.querySelector('code')?.textContent;
      if (!text) return;
      const copied = await copyTask(text);
      window.clearTimeout(timer);
      button.textContent = copied ? '已复制' : '请选中后手动复制';
      announce(copied ? '已复制，可以粘贴到 IDE。' : '无法访问剪贴板，请选中文字手动复制。');
      timer = window.setTimeout(() => { button.textContent = originalLabel; }, 1800);
    });
  }

  for (const btn of questionButtons) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.lpQuestion ?? '';
      if (!validQuestionIds.has(id)) return;
      enqueueMutation(() => {
        const isMastered = !progress.masteredQuestions.includes(id);
        return {
          mutation: { kind: 'question', id, active: isMastered },
          message: isMastered
            ? `已标记 ${id} 为已掌握。`
            : `已取消 ${id} 的已掌握标记。`,
        };
      });
    });
  }

  for (const group of chipGroups) {
    for (const chip of group.chips) {
      chip.addEventListener('click', () => {
        group.apply(group.read(chip));
        renderFilters(true);
      });
    }
  }

  document.addEventListener('learning:reset-filters', () => {
    activeProficiency = '';
    activeContext = '';
    activeState = 'all';
    renderFilters(false);
  });

  if (expandAllBtn) {
    expandAllBtn.addEventListener('click', () => {
      const expand = expandAllBtn.dataset.expanded !== 'true';
      for (const card of questionCards) {
        if (card.hidden) continue;
        const details = card.querySelector<HTMLDetailsElement>('[data-lp-q-details]');
        if (details) details.open = expand;
      }
      syncExpandAllButton();
    });
  }

  for (const details of questionDetails) {
    details.addEventListener('toggle', syncExpandAllButton);
  }

  for (const link of jumpLinks) {
    link.addEventListener('click', () => {
      const qid = link.dataset.lpJumpQuestion ?? '';
      const card = document.getElementById(`question-${qid}`);
      if (!(card instanceof HTMLElement)) return;
      const row = link.closest<HTMLElement>('[data-lp-lesson-row]');
      const back = card.querySelector<HTMLAnchorElement>('[data-lp-return-lesson]');
      if (row && back) {
        back.href = '#' + row.id;
        back.textContent = '← 返回本节 · ' + row.querySelector('.lp-lesson-title')?.textContent;
        back.hidden = false;
      }
      if (card.hidden) {
        activeProficiency = '';
        activeContext = '';
        activeState = 'all';
        renderFilters();
      }
      const details = card.querySelector<HTMLDetailsElement>('[data-lp-q-details]');
      if (details) details.open = true;
      syncExpandAllButton();
    });
  }

  const legendAnchorLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('a[href="#label-legend"]'),
  );
  const legendDetails = document.getElementById('label-legend');
  for (const link of legendAnchorLinks) {
    link.addEventListener('click', () => {
      if (legendDetails instanceof HTMLDetailsElement) {
        legendDetails.open = true;
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      const confirmed = window.confirm(
        `确定要清除本机保存的全部 ${courseName} 学习进度（入门课、进阶知识点与已掌握题目）吗？此操作无法撤销。`,
      );
      if (!confirmed) {
        announce('已取消清除学习进度。');
        return;
      }
      mutationQueue = mutationQueue
        .then(async () => {
          const result = await withProgressLock(() => clearProgress(storage, storageKey));
          if (!result.ok) {
            showAlert(result.error);
            renderProgress();
            announce(`未能清除本机存储，保留本次页面的 ${courseName} 勾选状态。`);
          } else {
            progress = emptyProgress();
            isCorrupt = false;
            corruptMessage = null;
            showAlert(null);
            renderProgress();
            announce(`已清除本机保存的 ${courseName} 学习进度。`);
          }
        })
        .catch((error) => {
          console.warn('清除学习进度失败：', error);
          showAlert('清除学习进度时发生异常，请重试或检查浏览器存储权限。');
          announce('清除学习进度时发生异常，请重试。');
        });
    });
  }
}
