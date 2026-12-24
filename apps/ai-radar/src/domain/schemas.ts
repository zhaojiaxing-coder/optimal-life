import { MAX_BASELINE_LENGTH } from '../evaluation/baseline.js';
import { z } from 'zod';

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const SAFE_ID_RE = /^[a-zA-Z0-9_-]{3,80}$/;
export const SafeIdSchema = z.string().regex(SAFE_ID_RE);
export const EVENT_KEY_RE = /^[a-zA-Z0-9_.:-]{3,140}$/;

export function isValidDateString(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const parts = value.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const ISO_TIMESTAMP_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

export const DateStringSchema = z.string().refine(isValidDateString, {
  message: '日期格式必须为有效的 YYYY-MM-DD',
});

export const IsoTimestampSchema = z
  .string()
  .min(10)
  .max(64)
  .refine((v) => ISO_TIMESTAMP_RE.test(v) && Number.isFinite(Date.parse(v)), {
    message: '时间戳必须为有效的 ISO 8601 格式',
  });

export const HttpUrlSchema = z.string().refine(isHttpUrl, {
  message: '链接必须是合法的 http 或 https URL',
});

export const SourceKindSchema = z.enum(['rss', 'atom', 'search']);

export const SourceCategorySchema = z.enum(['official', 'developer', 'research', 'community']);
export type SourceCategory = z.infer<typeof SourceCategorySchema>;

export const SourceLanguageSchema = z.enum(['zh', 'en', 'other']);
export type SourceLanguage = z.infer<typeof SourceLanguageSchema>;

export const SourceRoleSchema = z.enum([
  'original',
  'counterexample',
  'reproduction',
  'repost',
  'release',
]);
export type SourceRole = z.infer<typeof SourceRoleSchema>;

export const VerdictSchema = z.enum(['try', 'watch', 'skip']);
export type Verdict = z.infer<typeof VerdictSchema>;

export const EvidenceLevelSchema = z.enum([
  'independent_verified',
  'official_demo_only',
  'community_claim',
]);
export type EvidenceLevel = z.infer<typeof EvidenceLevelSchema>;

export const RadarCategorySchema = z.enum([
  'ai_coding',
  'tool_update',
  'concept',
  'research',
  'product',
]);
export type RadarCategory = z.infer<typeof RadarCategorySchema>;

export const SourceRefSchema = z.object({
  sourceId: SafeIdSchema,
  channelId: z.string().min(1).max(80),
  channelName: z.string().min(1).max(120),
  role: SourceRoleSchema,
  title: z.string().min(1).max(400),
  publisher: z.string().min(1).max(160),
  author: z.string().min(1).max(160),
  url: HttpUrlSchema,
  publishedAt: z.string().min(4).max(64).optional(),
  updatedAt: z.string().min(4).max(64).optional(),
  sourceType: SourceCategorySchema,
  language: SourceLanguageSchema,
  snippet: z.string().max(1200),
});
export type SourceRef = z.infer<typeof SourceRefSchema>;

export const ConceptPrimerSchema = z.object({
  concept: z.string().min(1).max(120),
  problemSolved: z.string().min(1).max(500),
  currentPractice: z.string().min(1).max(500),
  knownLimitations: z.string().min(1).max(500),
});

export const EvaluationInputSchema = z.object({
  practiceAndScenario: z.string().min(1).max(400),
  primaryUrl: HttpUrlSchema,
  evidenceSummary: z.string().min(1).max(800),
});

export const FactStatementSchema = z.object({
  text: z.string().min(1).max(600),
  sourceIds: z.array(SafeIdSchema).min(1),
});

export const RadarItemSchema = z.object({
  itemId: SafeIdSchema,
  eventKey: z.string().regex(EVENT_KEY_RE),
  titleZh: z.string().min(1).max(220),
  category: RadarCategorySchema,
  verdict: VerdictSchema,
  verdictReason: z.string().min(1).max(500),
  workflowChange: z.string().min(1).max(700),
  incrementalNote: z.string().max(500).optional(),
  applicableConditions: z.string().min(1).max(500),
  evidenceLevel: EvidenceLevelSchema,
  facts: z.array(FactStatementSchema).min(1),
  authorClaims: z.array(z.string().min(1).max(500)),
  editorInference: z.string().min(1).max(600),
  limitationsAndFailures: z.array(z.string().min(1).max(500)),
  conceptPrimer: ConceptPrimerSchema.optional(),
  sources: z.array(SourceRefSchema).min(1),
  evaluationEligible: z.boolean(),
  evaluationInput: EvaluationInputSchema,
});
export type RadarItem = z.infer<typeof RadarItemSchema>;

export const SourceStatusSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  kind: SourceKindSchema,
  category: SourceCategorySchema,
  language: SourceLanguageSchema,
  ok: z.boolean(),
  fetchedCount: z.number().int().nonnegative(),
  durationMs: z.number().int().nonnegative(),
  error: z.string().max(400).optional(),
});
export type SourceStatus = z.infer<typeof SourceStatusSchema>;

export const EditionSchema = z.object({
  date: DateStringSchema,
  generatedAt: z.string().min(10).max(64),
  status: z.enum(['complete', 'partial']),
  mode: z.enum(['ai', 'rules_only', 'offline']),
  summaryNote: z.string().min(1).max(600),
  items: z.array(RadarItemSchema).min(1),
  sourceFailures: z.array(SourceStatusSchema),
  stats: z.object({
    totalCandidates: z.number().int().nonnegative(),
    deduplicatedClusters: z.number().int().nonnegative(),
    selectedCount: z.number().int().nonnegative(),
    searchQueriesUsed: z.array(z.string().max(200)),
  }),
});
export type Edition = z.infer<typeof EditionSchema>;

export const RunStatusSchema = z.object({
  runId: SafeIdSchema,
  date: DateStringSchema,
  trigger: z.enum(['startup', 'scheduled', 'manual', 'cli']),
  mode: z.enum(['ai', 'rules_only', 'offline']),
  status: z.enum(['running', 'complete', 'partial', 'no_updates', 'failed']),
  startedAt: IsoTimestampSchema,
  finishedAt: IsoTimestampSchema.optional(),
  latestRealEditionDate: DateStringSchema.optional(),
  message: z.string().min(1).max(600),
  sourceResults: z.array(SourceStatusSchema),
  failedSources: z.array(SourceStatusSchema),
  searchQueries: z.array(z.string().max(200)),
  error: z.string().max(500).optional(),
});
export type RunStatus = z.infer<typeof RunStatusSchema>;

export const FavoriteEntrySchema = z.object({
  itemId: SafeIdSchema,
  eventKey: z.string().regex(EVENT_KEY_RE),
  editionDate: DateStringSchema,
  favoritedAt: z.string().min(10).max(64),
  item: RadarItemSchema,
});
export type FavoriteEntry = z.infer<typeof FavoriteEntrySchema>;

export const FavoritesStoreSchema = z.object({
  version: z.literal(1),
  favorites: z.array(FavoriteEntrySchema),
});

export const SeenEventSchema = z.object({
  eventKey: z.string().regex(EVENT_KEY_RE),
  canonicalTitle: z.string().min(1).max(300),
  canonicalUrl: HttpUrlSchema,
  versionTag: z.string().max(64).optional(),
  lastReportedDate: DateStringSchema,
  lastContentHash: z.string().min(8).max(128),
  lastEvidenceCount: z.number().int().nonnegative(),
  knownUrls: z.array(HttpUrlSchema),
});
export type SeenEvent = z.infer<typeof SeenEventSchema>;

export const SeenEventsStoreSchema = z.object({
  version: z.literal(1),
  events: z.array(SeenEventSchema),
});

export const EvaluationRecordSchema = z.object({
  evalId: SafeIdSchema,
  itemId: SafeIdSchema,
  editionDate: DateStringSchema,
  createdAt: z.string().min(10).max(64),
  status: z.enum(['completed', 'unavailable', 'timeout', 'error']),
  agent: z.literal('codex-readonly'),
  prompt: z.string().min(1).max(4000),
  output: z.string().max(24000).optional(),
  error: z.string().max(800).optional(),
  durationMs: z.number().int().nonnegative(),
});
export type EvaluationRecord = z.infer<typeof EvaluationRecordSchema>;

export const EvaluationsStoreSchema = z.object({
  version: z.literal(1),
  records: z.array(EvaluationRecordSchema),
});

export const CandidateRecordSchema = z.object({
  sourceId: SafeIdSchema,
  channelId: z.string().min(1).max(80),
  channelName: z.string().min(1).max(120),
  originKind: SourceKindSchema,
  sourceType: SourceCategorySchema,
  language: SourceLanguageSchema,
  title: z.string().min(1).max(400),
  url: HttpUrlSchema,
  publisher: z.string().min(1).max(160),
  author: z.string().min(1).max(160),
  publishedAt: z.string().min(4).max(64).optional(),
  updatedAt: z.string().min(4).max(64).optional(),
  snippet: z.string().max(1200),
});
export type CandidateRecord = z.infer<typeof CandidateRecordSchema>;

export const FavoriteRequestSchema = z.object({
  itemId: SafeIdSchema,
  editionDate: DateStringSchema.optional(),
});

export const GenerateRequestSchema = z.object({
  date: DateStringSchema.optional(),
  mode: z.enum(['auto', 'rules_only']).optional(),
});

export const EvaluateRequestSchema = z.object({
  itemId: SafeIdSchema,
  editionDate: DateStringSchema.optional(),
  baseline: z.string().trim().max(MAX_BASELINE_LENGTH).optional(),
});
