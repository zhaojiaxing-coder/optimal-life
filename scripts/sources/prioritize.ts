import { home } from '@server/storage/database';
import { prioritizeSources } from '@server/sources/prioritize';

const args = process.argv.slice(2);
if (args.length > 1 || args.some((a) => a !== '--offline'))
  throw new Error('用法 pnpm run rank [--offline]');

const { report, picks } = await prioritizeSources(home(), {
  offline: args.includes('--offline'),
});
console.log(
  '已初审',
  report.ranked.length,
  '模型调用',
  report.calls,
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
