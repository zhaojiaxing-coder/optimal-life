// 页面预览、复制与 Codex 只读评估共用同一段文本。
export const MAX_BASELINE_LENGTH = 500;

/** @param {string} text @returns {string} */
export function escapeDelimiterChars(text) {
  return text.replace(/```/g, "'''").replaceAll('<', '＜').replaceAll('>', '＞');
}

/** @param {string} prompt @param {string} [baseline] @returns {string} */
export function withBaseline(prompt, baseline = '') {
  const safePrompt = escapeDelimiterChars(prompt);
  const value = escapeDelimiterChars(baseline.trim());
  return value ? `${safePrompt}\n\n我的现有做法是${value}` : safePrompt;
}
