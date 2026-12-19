import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { resolveIssue, type ResolvedIssue, type WorkEntry } from '@/lib/content';
import { issueDataSchema, type IssueSlot } from '@/lib/schemas';
import { assessWork } from '@server/publishing/reading-length';
import { type DB, home, outside } from '@server/storage/database';
import { issue, work, localDay } from '@server/library/work-queries';

export interface EditionOptions {
  root?: string;
  day?: string;
}

export interface ResolvedEdition {
  resolved: ResolvedIssue;
  original: ResolvedIssue;
  isOverridden: boolean;
}

const POSITIVE_INT = /^[1-9]\d*$/;
const EDITION_FILENAME = /^([1-9]\d*)\.json$/;

export function parseIssueNumber(raw: string | number | null | undefined): number | undefined {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : undefined;
  }
  if (typeof raw !== 'string' || !POSITIVE_INT.test(raw)) return undefined;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function isWithin(parent: string, child: string): boolean {
  const rel = path.relative(parent, child);
  return Boolean(rel) && rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
}

function resolveEditionsDir(root: string): string | undefined {
  const safeRoot = outside(root);
  if (!existsSync(safeRoot)) return undefined;
  const realRoot = realpathSync(safeRoot);
  outside(realRoot);
  const editionsDir = path.join(realRoot, 'editorial', 'editions');
  if (!existsSync(editionsDir)) return undefined;
  if (!lstatSync(editionsDir).isDirectory()) return undefined;
  const realDir = realpathSync(editionsDir);
  outside(realDir);
  if (!isWithin(realRoot, realDir)) return undefined;
  return realDir;
}

function editionFilePath(root: string, issueNumber: number): string | undefined {
  const validNumber = parseIssueNumber(issueNumber);
  if (validNumber === undefined) return undefined;
  const realDir = resolveEditionsDir(root);
  if (!realDir) return undefined;
  const fileName = `${validNumber}.json`;
  const candidate = path.join(realDir, fileName);
  if (!existsSync(candidate)) return undefined;
  if (!lstatSync(candidate).isFile()) return undefined;
  const realFile = realpathSync(candidate);
  outside(realFile);
  if (path.relative(realDir, realFile) !== fileName) return undefined;
  return realFile;
}

/**
 * Resolves an optional private-layer editorial override at
 * `<root>/editorial/editions/<issueNumber>.json`.
 *
 * Validates strictly against `issueDataSchema` + `resolveIssue`, identity fields
 * (issueNumber, issueCode, plannedDate, issuedAt, issued status), explicit
 * pinned versions, distinct ready & released works, and path containment.
 * Any missing file or validation/IO error safely falls back to `original`.
 */
export function resolveEdition(
  db: DB,
  original: ResolvedIssue,
  options?: EditionOptions,
): ResolvedEdition {
  const fallback: ResolvedEdition = { resolved: original, original, isOverridden: false };
  try {
    const root = options?.root ?? home();
    const day = options?.day ?? localDay();
    const file = editionFilePath(root, original.issue.issueNumber);
    if (!file) return fallback;

    const candidate = issueDataSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
    const base = original.issue;
    if (
      candidate.issueNumber !== base.issueNumber ||
      candidate.issueCode !== base.issueCode ||
      candidate.plannedDate !== base.plannedDate ||
      candidate.issuedAt !== base.issuedAt ||
      candidate.status !== 'issued' ||
      !candidate.themeTitle.trim() ||
      !candidate.editorialNote.trim()
    ) {
      return fallback;
    }

    const slots: IssueSlot[] = [
      candidate.leadWork,
      candidate.knowledgeWork,
      candidate.discoveryWork,
      candidate.artWork,
    ].filter((slot): slot is IssueSlot => slot !== undefined);

    const seenSlugs = new Set<string>();
    const entries: WorkEntry[] = [];
    let shorts = 0;
    for (const slot of slots) {
      if (!slot.slug.trim() || !slot.version.trim() || !slot.sectionLabel.trim()) {
        return fallback;
      }
      if (seenSlugs.has(slot.slug)) return fallback;
      seenSlugs.add(slot.slug);

      const loaded = work(db, slot.slug, slot.version);
      if (!loaded) return fallback;
      if (
        loaded.data.slug !== slot.slug ||
        loaded.data.version !== slot.version ||
        loaded.data.status !== 'ready' ||
        loaded.data.publishedAt > day
      ) {
        return fallback;
      }
      const depth = assessWork(loaded.data, loaded.html, slot === candidate.leadWork);
      if (depth.reason || (depth.short && ++shorts > 1)) return fallback;
      loaded.data.readingMinutes = depth.minutes;
      entries.push(loaded);
    }

    const resolved = resolveIssue(candidate, entries);
    return { resolved, original, isOverridden: true };
  } catch {
    return fallback;
  }
}

export function readEdition(
  db: DB,
  number?: number,
  options?: EditionOptions,
): ResolvedEdition | undefined {
  if (number !== undefined && parseIssueNumber(number) === undefined) return undefined;
  const original = issue(db, number);
  if (!original) return undefined;
  return resolveEdition(db, original, options);
}

export function listOverriddenEditions(
  db: DB,
  options?: EditionOptions,
): ResolvedEdition[] {
  try {
    const root = options?.root ?? home();
    const realDir = resolveEditionsDir(root);
    if (!realDir) return [];
    const numbers = readdirSync(realDir)
      .map((name) => EDITION_FILENAME.exec(name)?.[1])
      .filter((raw): raw is string => raw !== undefined)
      .map((raw) => parseIssueNumber(raw))
      .filter((num): num is number => num !== undefined)
      .sort((a, b) => b - a);

    const editions: ResolvedEdition[] = [];
    for (const num of numbers) {
      const ed = readEdition(db, num, options);
      if (ed?.isOverridden) editions.push(ed);
    }
    return editions;
  } catch {
    return [];
  }
}
