export const PROGRESS_SCHEMA_VERSION = 1 as const;

export interface LearningProgress {
  schemaVersion?: typeof PROGRESS_SCHEMA_VERSION;
  completedLessons: string[];
  masteredQuestions: string[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LoadProgressResult {
  progress: LearningProgress;
  storageError: string | null;
  corrupt: boolean;
}

export interface ProgressMutation {
  kind: 'lesson' | 'question';
  id: string;
  active: boolean;
}

export interface UpdateProgressResult {
  progress: LearningProgress;
  ok: boolean;
  error: string | null;
  corrupt: boolean;
}

export interface SaveProgressResult {
  ok: boolean;
  error: string | null;
}

export interface ProgressStats {
  done: number;
  total: number;
  percent: number;
}

export function emptyProgress(): LearningProgress {
  return { schemaVersion: PROGRESS_SCHEMA_VERSION, completedLessons: [], masteredQuestions: [] };
}

function normalizeIdList(raw: unknown, validIds: ReadonlySet<string>): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    if (!validIds.has(item) || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

export function safeGetLocalStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadProgress(
  storage: StorageLike | null,
  storageKey: string,
  validLessonIds: ReadonlySet<string>,
  validQuestionIds: ReadonlySet<string>,
): LoadProgressResult {
  if (!storage) {
    return {
      progress: emptyProgress(),
      storageError: '当前浏览器环境不可使用本机存储，进度无法保存；课程与题库仍可正常阅读。',
      corrupt: false,
    };
  }
  let raw: string | null;
  try {
    raw = storage.getItem(storageKey);
  } catch {
    return {
      progress: emptyProgress(),
      storageError: '无法读取本机存储中的学习进度（可能被隐私设置拦截）；课程与题库仍可正常阅读。',
      corrupt: false,
    };
  }
  if (raw === null) {
    return { progress: emptyProgress(), storageError: null, corrupt: false };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      progress: emptyProgress(),
      storageError: '本机保存的学习进度格式已损坏，已暂停自动写入以免覆盖原数据；可继续阅读，或点击「清除本机进度」重置。',
      corrupt: true,
    };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      progress: emptyProgress(),
      storageError: '本机保存的学习进度数据无效，已暂停自动写入以免覆盖原数据；可继续阅读，或点击「清除本机进度」重置。',
      corrupt: true,
    };
  }
  const record = parsed as Record<string, unknown>;
  const hasKnownSchema =
    record.schemaVersion === undefined || record.schemaVersion === PROGRESS_SCHEMA_VERSION;
  const lessonsValid =
    record.completedLessons === undefined || Array.isArray(record.completedLessons);
  const questionsValid =
    record.masteredQuestions === undefined || Array.isArray(record.masteredQuestions);
  const hasAnyField =
    record.completedLessons !== undefined || record.masteredQuestions !== undefined;
  if (!hasKnownSchema || !lessonsValid || !questionsValid || !hasAnyField) {
    return {
      progress: emptyProgress(),
      storageError: '本机保存的学习进度数据无效，已暂停自动写入以免覆盖原数据；可继续阅读，或点击「清除本机进度」重置。',
      corrupt: true,
    };
  }
  return {
    progress: {
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      completedLessons: normalizeIdList(record.completedLessons, validLessonIds),
      masteredQuestions: normalizeIdList(record.masteredQuestions, validQuestionIds),
    },
    storageError: null,
    corrupt: false,
  };
}

export function saveProgress(
  storage: StorageLike | null,
  storageKey: string,
  progress: LearningProgress,
): SaveProgressResult {
  if (!storage) {
    return {
      ok: false,
      error: '当前浏览器环境不可使用本机存储，本次勾选仅在当前页面生效，刷新后不会保留。',
    };
  }
  try {
    const payload: LearningProgress = {
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      completedLessons: progress.completedLessons,
      masteredQuestions: progress.masteredQuestions,
    };
    storage.setItem(storageKey, JSON.stringify(payload));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: '写入本机存储失败（空间已满或被浏览器拦截），本次勾选仅在当前页面生效，刷新后不会保留。',
    };
  }
}

export function clearProgress(
  storage: StorageLike | null,
  storageKey: string,
): SaveProgressResult {
  if (!storage) {
    return {
      ok: false,
      error: '当前浏览器环境不可使用本机存储，本次页面勾选状态保持不变。',
    };
  }
  try {
    storage.removeItem(storageKey);
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: '清除本机存储失败（可能被浏览器拦截），本次页面勾选状态保持不变。',
    };
  }
}

export function setIdIncluded(
  list: readonly string[],
  id: string,
  included: boolean,
): string[] {
  const has = list.includes(id);
  if (included) {
    return has ? [...list] : [...list, id];
  }
  return has ? list.filter((item) => item !== id) : [...list];
}

export function applyMutation(
  progress: LearningProgress,
  mutation: ProgressMutation,
): LearningProgress {
  if (mutation.kind === 'lesson') {
    return {
      ...progress,
      completedLessons: setIdIncluded(progress.completedLessons, mutation.id, mutation.active),
    };
  }
  return {
    ...progress,
    masteredQuestions: setIdIncluded(progress.masteredQuestions, mutation.id, mutation.active),
  };
}

export function updateAndSaveProgress(
  storage: StorageLike | null,
  storageKey: string,
  currentProgress: LearningProgress,
  currentCorrupt: boolean,
  mutation: ProgressMutation,
  validLessonIds: ReadonlySet<string>,
  validQuestionIds: ReadonlySet<string>,
): UpdateProgressResult {
  const localNext = applyMutation(currentProgress, mutation);
  if (currentCorrupt) {
    return {
      progress: localNext,
      ok: false,
      error: '本机保存的学习进度已损坏，本次勾选仅在当前页面生效，不会覆盖原数据；如需重新保存，请点击「清除本机进度」重置。',
      corrupt: true,
    };
  }

  // 写入前重读最新存储并仅叠加本次单项变更，避免多个标签页相互覆盖。
  const latest = loadProgress(storage, storageKey, validLessonIds, validQuestionIds);
  if (latest.corrupt) {
    return {
      progress: localNext,
      ok: false,
      error: latest.storageError,
      corrupt: true,
    };
  }
  if (latest.storageError) {
    return {
      progress: localNext,
      ok: false,
      error: '无法写入本机存储（空间已满或被浏览器拦截），本次勾选仅在当前页面生效，刷新后不会保留。',
      corrupt: false,
    };
  }

  const merged = applyMutation(latest.progress, mutation);
  const saved = saveProgress(storage, storageKey, merged);
  return {
    progress: saved.ok ? merged : localNext,
    ok: saved.ok,
    error: saved.error,
    corrupt: false,
  };
}

export function computeStats(
  itemIds: readonly string[],
  doneIds: ReadonlySet<string>,
): ProgressStats {
  const total = itemIds.length;
  if (total === 0) return { done: 0, total: 0, percent: 0 };
  let done = 0;
  for (const id of itemIds) {
    if (doneIds.has(id)) done += 1;
  }
  return {
    done,
    total,
    percent: Math.round((done / total) * 100),
  };
}
