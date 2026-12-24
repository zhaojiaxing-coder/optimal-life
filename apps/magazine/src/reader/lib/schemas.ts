import { z } from 'zod';

export const WORK_KINDS = [
  'essay',
  'research',
  'guide',
  'external_curated',
  'photo_story',
] as const;

export const PROCESSING_MODES = [
  'original',
  'translation',
  'edited_digest',
  'independent_research',
  'external_guide',
  'photo_curation',
] as const;

export const WORK_STATUSES = [
  'inbox',
  'research',
  'draft',
  'review',
  'ready',
] as const;

export const ISSUE_STATUSES = ['planned', 'building', 'issued'] as const;

export const WORK_KIND_LABELS: Record<(typeof WORK_KINDS)[number], string> = {
  essay: '散文',
  research: '独立研究',
  guide: '生活指南',
  external_curated: '外链导读',
  photo_story: '纪实摄影',
};

export const PROCESSING_MODE_LABELS: Record<
  (typeof PROCESSING_MODES)[number],
  string
> = {
  original: '原作',
  translation: '译作',
  edited_digest: '精编',
  independent_research: '独立研究',
  external_guide: '外链导读',
  photo_curation: '摄影编选',
};

export const httpUrlSchema = z.url({
  protocol: /^https?$/,
  error: '链接须为 HTTP 或 HTTPS URL',
});

const isoDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, '日期须为 YYYY-MM-DD 格式');

export const personCreditSchema = z.object({
  name: z.string().min(1, '署名不能为空'),
  role: z.string().min(1).optional(),
  bio: z.string().min(1).optional(),
});

export const mediaAssetSchema = z.object({
  src: z.string().startsWith('/', '本地图片路径须以 / 开头'),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().min(1, '替代文字不能为空'),
  caption: z.string().min(1, '图注不能为空'),
  credit: z.string().min(1, '图像署名不能为空'),
  originalTitle: z.string().min(1).optional(),
  license: z.string().min(1, '图像许可不能为空'),
  sourceUrl: httpUrlSchema,
  focalPoint: z.string().default('50% 50%'),
});

export const photoPlateSchema = mediaAssetSchema.extend({
  id: z.string().min(1),
  plateNumber: z.string().min(1),
  location: z.string().min(1).optional(),
  orientation: z.enum(['landscape', 'portrait']),
  observationPrompt: z.string().min(1),
  photographerNote: z.string().min(1),
});

export const sourceEntrySchema = z.object({
  title: z.string().min(1, '来源标题不能为空'),
  author: z.string().min(1).optional(),
  publisher: z.string().min(1).optional(),
  year: z.string().min(1).optional(),
  url: httpUrlSchema,
  language: z.string().min(1, '须注明来源语言'),
  accessNote: z.string().min(1, '须注明访问条件'),
  verifiedAt: isoDateString,
  fallbackNote: z.string().min(1).optional(),
});

export const relatedWorkSchema = z.object({
  slug: z.string().min(1),
  relation: z.enum(['method_echo', 'scene_pair', 'counterpoint', 'further_reading']),
  reason: z.string().min(1, '关联作品须说明具体理由'),
});

export const revisionLogEntrySchema = z.object({
  version: z.string().min(1),
  date: isoDateString,
  summary: z.string().min(1),
});

export const workFrontmatterSchema = z
  .object({
    slug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug 须为小写字母、数字和连字符'),
    version: z.string().min(1),
    status: z.enum(WORK_STATUSES),
    title: z.string().min(1, '标题不能为空'),
    subtitle: z.string().min(1).optional(),
    deck: z.string().min(1, '导语不能为空'),
    kind: z.enum(WORK_KINDS),
    processingMode: z.enum(PROCESSING_MODES),
    topic: z.string().min(1),
    publishedAt: isoDateString,
    readingMinutes: z.number().int().positive(),
    authors: z.array(personCreditSchema).min(1, '每篇作品至少须有一位署名作者'),
    translators: z.array(personCreditSchema).default([]),
    editors: z.array(personCreditSchema).default([]),
    cover: mediaAssetSchema.optional(),
    sources: z.array(sourceEntrySchema).default([]),
    externalPrimaryUrl: httpUrlSchema.optional(),
    externalReadLabel: z.string().min(1).optional(),
    externalAccessSummary: z.string().min(1).optional(),
    photos: z.array(photoPlateSchema).default([]),
    relatedWorks: z.array(relatedWorkSchema).default([]),
    aliases: z.array(z.string().min(1)).default([]),
    questions: z.array(z.string().min(1)).default([]),
    revisionLog: z.array(revisionLogEntrySchema).min(1),
    dailySlot: z.enum(['leadWork', 'knowledgeWork', 'discoveryWork', 'artWork']).optional(),
    sourceDigest: z.string().regex(/^[a-f0-9]{64}$/).optional(),
    reviewDigest: z.string().regex(/^[a-f0-9]{64}$/).optional(),
    dailyIntro: z.string().min(1).optional(),
    showTomatoChart: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (
      (data.kind === 'research' || data.kind === 'external_curated') &&
      data.sources.length === 0
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['sources'],
        message: '研究稿与外链导读至少须包含一条已核实出处',
      });
    }
    if (data.kind === 'external_curated' && !data.externalPrimaryUrl) {
      ctx.addIssue({
        code: 'custom',
        path: ['externalPrimaryUrl'],
        message: '外链导读须提供 externalPrimaryUrl',
      });
    }
    if (data.kind === 'photo_story' && data.photos.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['photos'],
        message: '纪实摄影稿件至少须包含一组照片（photos）',
      });
    }
  });

export const issueSlotSchema = z.object({
  slug: z.string().min(1),
  version: z.string().min(1),
  sectionLabel: z.string().min(1),
});

export const issueDataSchema = z.object({
  issueNumber: z.number().int().positive(),
  issueCode: z.string().min(1),
  plannedDate: isoDateString,
  issuedAt: isoDateString,
  status: z.enum(ISSUE_STATUSES),
  themeTitle: z.string().min(1),
  editorialNote: z.string().min(1),
  leadWork: issueSlotSchema,
  knowledgeWork: issueSlotSchema.optional(),
  discoveryWork: issueSlotSchema.optional(),
  artWork: issueSlotSchema.optional(),
});

export type WorkFrontmatter = z.infer<typeof workFrontmatterSchema>;
export type IssueData = z.infer<typeof issueDataSchema>;
export type IssueSlot = z.infer<typeof issueSlotSchema>;
export type MediaAsset = z.infer<typeof mediaAssetSchema>;
export type PhotoPlate = z.infer<typeof photoPlateSchema>;
export type SourceEntry = z.infer<typeof sourceEntrySchema>;
