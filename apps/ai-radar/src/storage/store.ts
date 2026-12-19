import { Favorites } from '../favorites/favorites.js';
import { mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';
import { commitEdition } from './edition-commit.js';
import {
  DateStringSchema,
  EditionSchema,
  EvaluationsStoreSchema,
  RunStatusSchema,
  SAFE_ID_RE,
  SeenEventsStoreSchema,
  type Edition,
  type EvaluationRecord,
  type RunStatus,
  type SeenEvent,
} from '../domain/schemas.js';
import { readJsonValidatedSync, withFileMutex, writeJsonAtomicSync } from './atomic-json.js';

const MAX_SEEN_EVENTS = 400;
const MAX_EVENT_LINKS = 20;
const MAX_RUNS = 40;
const MAX_EVALUATIONS = 100;

const RunsStoreSchema = z.object({
  version: z.literal(1),
  runs: z.array(RunStatusSchema),
});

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
    return withFileMutex(file, () => {
      try {
        return readJsonValidatedSync(file, EditionSchema.nullable(), () => null) ?? undefined;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw error;
      }
    });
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
    return withFileMutex(this.seenEventsFile, () => {
      const store = readJsonValidatedSync(this.seenEventsFile, SeenEventsStoreSchema, () => ({
        version: 1 as const,
        events: [],
      }));
      return store.events.filter((ev) => ev.lastReportedDate < cutoff);
    });
  }

  async recordSeenEvents(eventsToUpsert: SeenEvent[]): Promise<void> {
    if (eventsToUpsert.length === 0) return;
    return withFileMutex(this.seenEventsFile, () => {
      const store = readJsonValidatedSync(this.seenEventsFile, SeenEventsStoreSchema, () => ({
        version: 1 as const,
        events: [],
      }));
      const map = new Map<string, SeenEvent>();
      for (const ev of store.events) {
        map.set(ev.eventKey, ev);
      }
      for (const incoming of eventsToUpsert) {
        const prev = map.get(incoming.eventKey);
        if (!prev) {
          map.set(incoming.eventKey, incoming);
        } else {
          const mergedUrls = Array.from(new Set([...incoming.knownUrls, ...prev.knownUrls])).slice(0, MAX_EVENT_LINKS);
          map.set(incoming.eventKey, {
            ...incoming,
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
    return withFileMutex(this.runsFile, () => {
      const store = readJsonValidatedSync(this.runsFile, RunsStoreSchema, () => ({
        version: 1 as const,
        runs: [],
      }));
      const filtered = store.runs.filter((r) => r.runId !== validated.runId);
      const next = [validated, ...filtered].slice(0, MAX_RUNS);
      writeJsonAtomicSync(this.runsFile, {
        version: 1 as const,
        runs: next,
      });
      return validated;
    });
  }

  async getLatestRun(): Promise<RunStatus | undefined> {
    return withFileMutex(this.runsFile, () => {
      const store = readJsonValidatedSync(this.runsFile, RunsStoreSchema, () => ({
        version: 1 as const,
        runs: [],
      }));
      return store.runs[0];
    });
  }

  async listRuns(): Promise<RunStatus[]> {
    return withFileMutex(this.runsFile, () => {
      const store = readJsonValidatedSync(this.runsFile, RunsStoreSchema, () => ({
        version: 1 as const,
        runs: [],
      }));
      return store.runs;
    });
  }

  async saveEvaluation(record: EvaluationRecord): Promise<EvaluationRecord> {
    const validated = EvaluationsStoreSchema.shape.records.element.parse(record);
    return withFileMutex(this.evaluationsFile, () => {
      const store = readJsonValidatedSync(this.evaluationsFile, EvaluationsStoreSchema, () => ({
        version: 1 as const,
        records: [],
      }));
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
      z.string().regex(SAFE_ID_RE).parse(itemId);
    }
    return withFileMutex(this.evaluationsFile, () => {
      const store = readJsonValidatedSync(this.evaluationsFile, EvaluationsStoreSchema, () => ({
        version: 1 as const,
        records: [],
      }));
      return itemId ? store.records.filter((r) => r.itemId === itemId) : store.records;
    });
  }
}
