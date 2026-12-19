// 页面预览、复制与 Codex 只读评估共用同一段文本。
export const MAX_BASELINE_LENGTH = 500;

/** @param {string} prompt @param {string} [baseline] */
export function withBaseline(prompt, baseline = '') {
  const value = baseline.trim().replaceAll('<', '＜').replaceAll('>', '＞');
  return value ? prompt + '\n\n我的现有做法是' + value : prompt;
}
