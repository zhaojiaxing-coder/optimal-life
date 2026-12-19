import { type ResolvedIssue } from '@/lib/content';
import { assessWork } from '@server/publishing/reading-length';
import { localDay } from '@server/library/work-queries';
import { type DB } from '@server/storage/database';
import { readableWork, type StoredWork } from '@server/library/work-queries';
import {
  listOverriddenEditions,
  readEdition,
  type EditionOptions,
} from '@server/publishing/edition';

export interface WorkIssueContext {
  resolved: ResolvedIssue;
  isOriginalIssue: boolean;
}

/**
 * Returns the active current version of an issue's lead work when it qualifies
 * as a post-publication revision: same slug, ready status, release date arrived,
 * different version from the issue's pinned lead, and not pinned in another issue.
 */
export function resolveRevisedLead(
  db: DB,
  resolved: ResolvedIssue,
  day = localDay(),
): StoredWork | undefined {
  const leadSlug = resolved.lead.work.data.slug;
  const current = readableWork(db, leadSlug, undefined, day);
  if (!current) return undefined;
  const { status, publishedAt, version } = current.data;
  if (status !== 'ready') return undefined;
  if (publishedAt > day) return undefined;
  if (version === resolved.lead.pinnedVersion) return undefined;
  const issuedElsewhere = db
    .prepare('SELECT 1 FROM slots JOIN versions USING(id) WHERE slug=? AND version=?')
    .get(leadSlug, version);
  if (issuedElsewhere) return undefined;
  const depth = assessWork(current.data, current.html, true);
  if (depth.reason) return undefined;
  current.data.readingMinutes = depth.minutes;
  return current;
}

/**
 * Checks whether a newer current version is ready and released to be linked
 * from a historical issue/version reading view.
 */
export function isReadableRevision(
  current: StoredWork,
  viewingVersion: string,
  day = localDay(),
): boolean {
  return (
    current.data.version !== viewingVersion &&
    current.data.status === 'ready' &&
    current.data.publishedAt <= day &&
    !assessWork(current.data, current.html).reason
  );
}

/**
 * Resolves the issue context for a work page when no ?issue= parameter is given.
 * Prefers the latest active issue (including valid private editorial overrides)
 * pinning the exact version being viewed; falls back to an overridden original
 * issue if that exact version was pinned there; when viewing the current version
 * without ?v=, falls back to the latest issue containing the slug so issue peer
 * navigation remains available without faking pinnedVersion.
 */
export function resolveIssueContextForWork(
  db: DB,
  slug: string,
  entry: StoredWork,
  explicitVersion: string | null,
  options?: EditionOptions,
): WorkIssueContext | undefined {
  const day = options?.day ?? localDay();
  const overrides = listOverriddenEditions(db, { ...options, day });

  const pickHigherActive = (
    a: ResolvedIssue | undefined,
    b: ResolvedIssue | undefined,
  ): WorkIssueContext | undefined => {
    if (a && b) {
      return {
        resolved: a.issue.issueNumber >= b.issue.issueNumber ? a : b,
        isOriginalIssue: false,
      };
    }
    if (a) return { resolved: a, isOriginalIssue: false };
    if (b) return { resolved: b, isOriginalIssue: false };
    return undefined;
  };

  const overrideExact = overrides.find((ed) =>
    ed.resolved.orderedSlots.some(
      (s) => s.work.data.slug === slug && s.pinnedVersion === entry.data.version,
    ),
  )?.resolved;

  const exactRow = db
    .prepare(
      `SELECT number FROM slots JOIN versions USING(id)
       WHERE slug=? AND version=? ORDER BY number DESC LIMIT 1`,
    )
    .get(slug, entry.data.version);
  let originalExactFallback: WorkIssueContext | undefined;
  if (exactRow) {
    const dbEd = readEdition(db, Number(exactRow.number), { ...options, day });
    if (dbEd) {
      if (!dbEd.isOverridden) {
        return pickHigherActive(dbEd.resolved, overrideExact);
      }
      if (overrideExact) return { resolved: overrideExact, isOriginalIssue: false };
      originalExactFallback = { resolved: dbEd.original, isOriginalIssue: true };
    }
  }
  if (overrideExact) return { resolved: overrideExact, isOriginalIssue: false };
  if (originalExactFallback) return originalExactFallback;

  if (
    explicitVersion === null &&
    entry.data.status === 'ready' &&
    entry.data.publishedAt <= day
  ) {
    const overrideSlug = overrides.find((ed) =>
      ed.resolved.orderedSlots.some((s) => s.work.data.slug === slug),
    )?.resolved;

    const slugRow = db
      .prepare(
        `SELECT number FROM slots JOIN versions USING(id)
         WHERE slug=? ORDER BY number DESC LIMIT 1`,
      )
      .get(slug);
    if (slugRow) {
      const dbEd = readEdition(db, Number(slugRow.number), { ...options, day });
      if (dbEd) {
        if (!dbEd.isOverridden) {
          return pickHigherActive(dbEd.resolved, overrideSlug);
        }
        if (overrideSlug) return { resolved: overrideSlug, isOriginalIssue: false };
        return { resolved: dbEd.original, isOriginalIssue: true };
      }
    }
    if (overrideSlug) return { resolved: overrideSlug, isOriginalIssue: false };
  }
  return undefined;
}

export function resolveIssueForWork(
  db: DB,
  slug: string,
  entry: StoredWork,
  explicitVersion: string | null,
  day = localDay(),
): ResolvedIssue | undefined {
  return resolveIssueContextForWork(db, slug, entry, explicitVersion, { day })?.resolved;
}
