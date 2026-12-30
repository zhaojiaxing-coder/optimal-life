import { Favorites } from '../favorites/favorites.js';
import { mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';
import { commitEdition } from './edition-commit.js';
import { compareVersionTags } from '../selection/deduplicate.js';
import {
  DateStringSchema,
  EditionSchema,
  EvaluationRecordSchema,
  EvaluationsStoreSchema,
  RunStatusSchema,
  SafeIdSchema,
  SeenEventsStoreSchema,
  type Edition,
  type EvaluationRecord,
  type RunStatus,
  type SeenEvent,
} from '../domain/schemas.js';
import {
  readJsonValidatedCachedSync,
  withFileMutex,
  withValidatedJson,
  writeJsonAtomicSync,
} from './atomic-json.js';

const MAX_SEEN_EVENTS = 400;
const MAX_EVENT_LINKS = 200;
const MAX_RUNS = 40;
const MAX_EVALUATIONS = 100;

function compareRunsNewestFirst(a: RunStatus, b: RunStatus): number {
  const dateDiff = b.date.localeCompare(a.date);
  if (dateDiff !== 0) return dateDiff;
  const tsA = Date.parse(a.finishedAt ?? a.startedAt);
  const tsB = Date.parse(b.finishedAt ?? b.startedAt);
  return (Number.isFinite(tsB) ? tsB : 0) - (Number.isFinite(tsA) ? tsA : 0);
}

function pickHigherVersionTag(a?: string, b?: string): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return compareVersionTags(a, b) >= 0 ? a : b;
}

// Hoist nullable schema so cached reads match the same schema instance across calls.
const NullableEditionSchema = EditionSchema.nullable();

const RunsStoreSchema = z.object({
  version: z.literal(1),
  runs: z.array(RunStatusSchema),
});

const emptySeenEvents = () => ({ version: 1 as const, events: [] });
const emptyRuns = () => ({ version: 1 as const, runs: [] });
const emptyEvaluations = () => ({ version: 1 as const, records: [] });

export class RadarStore {
  readonly dataDir: string;
  readonly editionsDir: string;
  readonly favorites: Favorites;
  readonly seenEventsFile: string;
  readonly runsFile: string;
  readonly evaluationsFile: string;

  constructor(dataDir: string) {
    this.dataDir = resolve(dataDir);
    this.editionsDir = join(this.dataDir, 'editions');
    this.favorites = new Favorites(join(this.dataDir, 'favorites.json'), this);
    this.seenEventsFile = join(this.dataDir, 'seen-events.json');
    this.runsFile = join(this.dataDir, 'runs.json');
    this.evaluationsFile = join(this.dataDir, 'evaluations.json');
  }

  async init(): Promise<void> {
    mkdirSync(this.dataDir, { recursive: true });
    mkdirSync(this.editionsDir, { recursive: true });
    await commitEdition(this);
  }

  private editionFilePath(date: string): string {
    const validDate = DateStringSchema.parse(date);
    return join(this.editionsDir, `${validDate}.json`);
  }

  async listEditionDates(): Promise<string[]> {
    mkdirSync(this.editionsDir, { recursive: true });
    const entries = readdirSync(this.editionsDir, { withFileTypes: true });
    const dates: string[] = [];
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      const candidate = entry.name.slice(0, -5);
      const parsed = DateStringSchema.safeParse(candidate);
      if (parsed.success) {
        dates.push(parsed.data);
      }
    }
    return dates.sort((a, b) => b.localeCompare(a));
  }

  async getLatestEditionDate(): Promise<string | undefined> {
    const dates = await this.listEditionDates();
    return dates[0];
  }

  async getEdition(date: string): Promise<Edition | undefined> {
    const file = this.editionFilePath(date);
    const ed = readJsonValidatedCachedSync(file, NullableEditionSchema, () => null);
    return ed ?? undefined;
  }

  async saveEdition(edition: Edition): Promise<Edition> {
    const validated = EditionSchema.parse(edition);
    const file = this.editionFilePath(validated.date);
    return withFileMutex(file, () => {
      writeJsonAtomicSync(file, validated);
      return validated;
    });
  }

  async getSeenEventsBefore(date: string): Promise<SeenEvent[]> {
    const cutoff = DateStringSchema.parse(date);
    const store = readJsonValidatedCachedSync(this.seenEventsFile, SeenEventsStoreSchema, emptySeenEvents);
    return store.events.filter((ev) => ev.lastReportedDate < cutoff);
  }

  async recordSeenEvents(eventsToUpsert: SeenEvent[]): Promise<void> {
    if (eventsToUpsert.length === 0) return;
    return withValidatedJson(this.seenEventsFile, SeenEventsStoreSchema, emptySeenEvents, (store) => {
      const map = new Map<string, SeenEvent>();
      for (const ev of store.events) {
        map.set(ev.eventKey, ev);
      }
      for (const incoming of eventsToUpsert) {
        const prev = map.get(incoming.eventKey);
        if (!prev) {
          map.set(incoming.eventKey, {
            ...incoming,
            knownUrls: Array.from(new Set(incoming.knownUrls)).slice(0, MAX_EVENT_LINKS),
          });
        } else {
          const incomingIsNewerOrSame = incoming.lastReportedDate >= prev.lastReportedDate;
          const base = incomingIsNewerOrSame ? incoming : prev;
          const other = incomingIsNewerOrSame ? prev : incoming;
          const mergedUrls = Array.from(new Set([...base.knownUrls, ...other.knownUrls])).slice(
            0,
            MAX_EVENT_LINKS,
          );
          map.set(incoming.eventKey, {
            ...base,
            versionTag: pickHigherVersionTag(prev.versionTag, incoming.versionTag),
            lastEvidenceCount:
              incoming.lastReportedDate === prev.lastReportedDate
                ? Math.max(prev.lastEvidenceCount, incoming.lastEvidenceCount)
                : base.lastEvidenceCount,
            knownUrls: mergedUrls,
          });
        }
      }
      // Keep bounded recent history (400 events) sorted by newest report date.
      const bounded = Array.from(map.values())
        .sort((a, b) => b.lastReportedDate.localeCompare(a.lastReportedDate))
        .slice(0, MAX_SEEN_EVENTS);
      writeJsonAtomicSync(this.seenEventsFile, {
        version: 1 as const,
        events: bounded,
      });
    });
  }

  async saveRun(run: RunStatus): Promise<RunStatus> {
    const validated = RunStatusSchema.parse(run);
    return withValidatedJson(this.runsFile, RunsStoreSchema, emptyRuns, (store) => {
      const filtered = store.runs.filter((r) => r.runId !== validated.runId);
      const next = [validated, ...filtered].sort(compareRunsNewestFirst).slice(0, MAX_RUNS);
      writeJsonAtomicSync(this.runsFile, {
        version: 1 as const,
        runs: next,
      });
      return validated;
    });
  }

  async getLatestRun(date?: string): Promise<RunStatus | undefined> {
    const runs = await this.listRuns();
    return date === undefined ? runs[0] : runs.find(run => run.date === date);
  }

  async listRuns(): Promise<RunStatus[]> {
    const store = readJsonValidatedCachedSync(this.runsFile, RunsStoreSchema, emptyRuns);
    return [...store.runs].sort(compareRunsNewestFirst);
  }

  async saveEvaluation(record: EvaluationRecord): Promise<EvaluationRecord> {
    const validated = EvaluationRecordSchema.parse(record);
    return withValidatedJson(this.evaluationsFile, EvaluationsStoreSchema, emptyEvaluations, (store) => {
      const next = [validated, ...store.records.filter((r) => r.evalId !== validated.evalId)].slice(
        0,
        MAX_EVALUATIONS,
      );
      writeJsonAtomicSync(this.evaluationsFile, {
        version: 1 as const,
        records: next,
      });
      return validated;
    });
  }

  async listEvaluations(itemId?: string): Promise<EvaluationRecord[]> {
    if (itemId !== undefined) {
      SafeIdSchema.parse(itemId);
    }
    const store = readJsonValidatedCachedSync(this.evaluationsFile, EvaluationsStoreSchema, emptyEvaluations);
    return itemId ? store.records.filter((r) => r.itemId === itemId) : store.records;
  }
}
