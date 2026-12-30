import { z } from 'zod';
import { httpUrlSchema } from '@/lib/schemas';

export const TIP_LEVELS = ['red_line', 'consensus', 'conditional'] as const;
export type TipLevel = (typeof TIP_LEVELS)[number];

export const TIP_LEVEL_LABELS: Record<TipLevel, string> = {
  red_line: '红线',
  consensus: '共识',
  conditional: '有条件适用',
};

export const TIP_REGIONS = ['cn', 'intl', 'paper'] as const;
export type TipRegion = (typeof TIP_REGIONS)[number];

export const TIP_REGION_LABELS: Record<TipRegion, string> = {
  cn: '国内',
  intl: '国际',
  paper: '研究',
};

const isoDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, '日期须为 YYYY-MM-DD 格式');

const slugString = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, '标识须为小写字母、数字和连字符');

export const tipSourceSchema = z.object({
  region: z.enum(TIP_REGIONS),
  authority: z.string().trim().min(1, '权威机构名不能为空'),
  title: z.string().trim().min(1, '来源标题不能为空'),
  url: httpUrlSchema,
  verifiedAt: isoDateString,
  effectiveNote: z.string().trim().min(1).optional(),
});

export const tipItemSchema = z.object({
  id: slugString,
  title: z.string().trim().min(1, '标题不能为空'),
  level: z.enum(TIP_LEVELS),
  action: z.string().trim().min(1, '照做步骤不能为空'),
  avoid: z.string().trim().min(1).optional(),
  why: z.string().trim().min(1, '原理说明不能为空'),
  scope: z.string().trim().min(1, '适用范围不能为空'),
  divergence: z.string().trim().min(1).optional(),
  sourceGap: z.string().trim().min(1).optional(),
  tags: z.array(z.string().trim().min(1)).default([]),
  sources: z.array(tipSourceSchema).min(1, '每条准则至少须有一个已核实权威来源'),
});

export const tipCategoryFileSchema = z.object({
  slug: slugString,
  category: z.string().trim().min(1, '分类名不能为空'),
  order: z.number().int().positive(),
  description: z.string().trim().min(1, '分类说明不能为空'),
  tips: z.array(tipItemSchema).min(1, '每个分类至少须包含一条准则'),
});

export type TipSource = z.infer<typeof tipSourceSchema>;
export type TipItem = z.infer<typeof tipItemSchema>;
export type TipCategory = z.infer<typeof tipCategoryFileSchema>;

export interface TipsCatalog {
  available: boolean;
  categories: TipCategory[];
  totalCount: number;
  skippedCount: number;
  latestVerifiedAt?: string;
}

export function buildTipSearchText(categoryName: string, tip: TipItem): string {
  const sourceText = tip.sources
    .map((s) => `${TIP_REGION_LABELS[s.region]} ${s.authority} ${s.title} ${s.effectiveNote ?? ''}`)
    .join(' ');
  return [
    categoryName,
    TIP_LEVEL_LABELS[tip.level],
    tip.title,
    tip.action,
    tip.avoid ?? '',
    tip.why,
    tip.scope,
    tip.divergence ?? '',
    tip.tags.join(' '),
    sourceText,
  ]
    .join(' ')
    .toLowerCase();
}

export function parseTipLevel(raw: string | null | undefined): TipLevel | undefined {
  if (raw === 'red_line' || raw === 'consensus' || raw === 'conditional') return raw;
  return undefined;
}
