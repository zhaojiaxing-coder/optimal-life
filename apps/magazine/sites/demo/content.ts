import type { CollectionEntry } from 'astro:content';
import { getCollection } from 'astro:content';
import { resolveIssue, type ResolvedIssue } from '@/lib/content';
type WorkEntry = CollectionEntry<'works'>;

export async function getAllReadyWorks(): Promise<WorkEntry[]> {
  const works = await getCollection('works', ({ data }) => data.status === 'ready');
  return works;
}

export async function getLatestIssuedIssue(): Promise<ResolvedIssue> {
  const [issues, works] = await Promise.all([
    getCollection('issues', ({ data }) => data.status === 'issued'),
    getAllReadyWorks(),
  ]);

  if (issues.length === 0) {
    throw new Error('尚未找到已发布的期次（status: issued）。');
  }

  const sorted = [...issues].sort((a, b) => b.data.issueNumber - a.data.issueNumber);
  const latest = sorted[0];
  if (!latest) {
    throw new Error('无法解析最新期次。');
  }

  return resolveIssue(latest.data, works);
}
