import { type ResolvedIssue } from '../src/lib/content';
import { localDay } from '../src/storage/daily';
import { type DB } from '../src/storage/database';
import { issue, work, type StoredWork } from '../src/storage/read';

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
  const current = work(db, leadSlug);
  if (!current) return undefined;
  const { status, publishedAt, version } = current.data;
  if (status !== 'ready') return undefined;
  if (publishedAt > day) return undefined;
  if (version === resolved.lead.pinnedVersion) return undefined;
  const issuedElsewhere = db
    .prepare('SELECT 1 FROM slots JOIN versions USING(id) WHERE slug=? AND version=?')
    .get(leadSlug, version);
  if (issuedElsewhere) return undefined;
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
    current.data.publishedAt <= day
  );
}

/**
 * Resolves the issue context for a work page when no ?issue= parameter is given.
 * Prefers the latest issue pinning the exact version being viewed; when viewing
 * the current version without ?v=, falls back to the latest issue containing the
 * slug so issue peer navigation remains available without faking pinnedVersion.
 */
export function resolveIssueForWork(
  db: DB,
  slug: string,
  entry: StoredWork,
  explicitVersion: string | null,
  day = localDay(),
): ResolvedIssue | undefined {
  const exactRow = db
    .prepare(
      `SELECT number FROM slots JOIN versions USING(id)
       WHERE slug=? AND version=? ORDER BY number DESC LIMIT 1`,
    )
    .get(slug, entry.data.version);
  if (exactRow) return issue(db, Number(exactRow.number));

  if (
    explicitVersion === null &&
    entry.data.status === 'ready' &&
    entry.data.publishedAt <= day
  ) {
    const slugRow = db
      .prepare(
        `SELECT number FROM slots JOIN versions USING(id)
         WHERE slug=? ORDER BY number DESC LIMIT 1`,
      )
      .get(slug);
    if (slugRow) return issue(db, Number(slugRow.number));
  }
  return undefined;
}
