import { home } from '@server/storage/database';
import { prioritizeSources } from '@server/sources/prioritize';

const args = process.argv.slice(2);
const allowed = new Set(['--offline', '--rules-only']);
if (args.some((a) => !allowed.has(a)))
  throw new Error('用法 pnpm run rank [--offline] [--rules-only]');

const { report, picks } = await prioritizeSources(home(), {
  offline: args.includes('--offline'),
  rulesOnly: args.includes('--rules-only'),
});
console.log(
  '模型',
  report.model,
  '已初审',
  report.ranked.length,
  'AI调用',
  report.calls,
  '规则初筛',
  report.ruled,
  '复用',
  report.cached,
  '原站请求',
  report.fetched,
  '跳过',
  report.skipped.length,
);
for (const pick of picks) {
  console.log(pick.score, pick.topic, pick.verification ? '需专项核实 · ' + pick.guide : pick.guide);
}
if (!report.ranked.length) process.exitCode = 1;
