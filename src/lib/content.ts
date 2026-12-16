import type { CollectionEntry } from 'astro:content';
import { getCollection } from 'astro:content';
import type { IssueData, IssueSlot, WorkFrontmatter } from './schemas';

export type WorkEntry = CollectionEntry<'works'>;
export type IssueEntry = CollectionEntry<'issues'>;

export interface ResolvedIssueSlot {
  slotKey: 'leadWork' | 'knowledgeWork' | 'discoveryWork' | 'artWork';
  sectionLabel: string;
  pinnedVersion: string;
  work: WorkEntry;
}

export interface ResolvedIssue {
  issue: IssueData;
  lead: ResolvedIssueSlot;
  secondarySlots: ResolvedIssueSlot[];
  orderedSlots: ResolvedIssueSlot[];
}

export interface IssueNavigation {
  issue: IssueData;
  currentIndex: number;
  total: number;
  prev: ResolvedIssueSlot | null;
  next: ResolvedIssueSlot | null;
}

export function formatChineseDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
    return isoDate;
  }
  return `${year}年${month}月${day}日`;
}

export function formatCreditsLine(work: WorkFrontmatter): string {
  const parts: string[] = [];
  if (work.authors.length > 0) {
    const label = work.kind === 'photo_story' ? '摄影' : work.kind === 'external_curated' ? '原作' : '文';
    parts.push(`${label}／${work.authors.map((a) => a.name).join('、')}`);
  }
  if (work.translators.length > 0) {
    parts.push(`译／${work.translators.map((t) => t.name).join('、')}`);
  }
  if (work.editors.length > 0) {
    parts.push(`编／${work.editors.map((e) => e.name).join('、')}`);
  }
  return parts.join('　');
}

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

  const sorted = [...issues].sort(
    (a, b) => b.data.issueNumber - a.data.issueNumber,
  );
  const latest = sorted[0];
  if (!latest) {
    throw new Error('无法解析最新期次。');
  }

  return resolveIssue(latest.data, works);
}

export function resolveIssue(
  issue: IssueData,
  works: WorkEntry[],
): ResolvedIssue {
  const bySlug = new Map<string, WorkEntry>();
  for (const w of works) {
    bySlug.set(w.data.slug, w);
  }

  const resolveSlot = (
    slotKey: ResolvedIssueSlot['slotKey'],
    slot: IssueSlot,
  ): ResolvedIssueSlot => {
    const found = bySlug.get(slot.slug);
    if (!found) {
      throw new Error(
        `期次 ${issue.issueCode} 的 ${slotKey} 引用了不存在或未就绪的作品 slug="${slot.slug}"`,
      );
    }
    if (found.data.version !== slot.version) {
      throw new Error(
        `期次 ${issue.issueCode} 的 ${slotKey} 绑定版本 ${slot.version}，但作品 "${slot.slug}" 当前版本为 ${found.data.version}`,
      );
    }
    return {
      slotKey,
      sectionLabel: slot.sectionLabel,
      pinnedVersion: slot.version,
      work: found,
    };
  };

  const lead = resolveSlot('leadWork', issue.leadWork);
  const secondarySlots: ResolvedIssueSlot[] = [];

  if (issue.knowledgeWork) {
    secondarySlots.push(resolveSlot('knowledgeWork', issue.knowledgeWork));
  }
  if (issue.discoveryWork) {
    secondarySlots.push(resolveSlot('discoveryWork', issue.discoveryWork));
  }
  if (issue.artWork) {
    secondarySlots.push(resolveSlot('artWork', issue.artWork));
  }

  return {
    issue,
    lead,
    secondarySlots,
    orderedSlots: [lead, ...secondarySlots],
  };
}

export function getIssueNavigationForSlug(
  resolved: ResolvedIssue,
  slug: string,
): IssueNavigation | null {
  const idx = resolved.orderedSlots.findIndex((s) => s.work.data.slug === slug);
  if (idx === -1) return null;
  return {
    issue: resolved.issue,
    currentIndex: idx,
    total: resolved.orderedSlots.length,
    prev: idx > 0 ? (resolved.orderedSlots[idx - 1] ?? null) : null,
    next:
      idx < resolved.orderedSlots.length - 1
        ? (resolved.orderedSlots[idx + 1] ?? null)
        : null,
  };
}
