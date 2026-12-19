import { z } from 'zod';

const recordEntrySchema = z.object({
  slug: z.string(),
  version: z.string(),
});

export const RecordUpdateSchema = z.discriminatedUnion('kind', [
  recordEntrySchema.extend({ kind: z.literal('favorite'), saved: z.boolean() }),
  recordEntrySchema.extend({ kind: z.literal('progress'), anchor: z.string().max(256).min(1) }),
]);
export type RecordUpdate = z.infer<typeof RecordUpdateSchema>;

export const SHARE_ACTIONS = ['queue', 'approve', 'withdraw'] as const;
export type ShareAction = (typeof SHARE_ACTIONS)[number];

export const ShareDecisionSchema = z.object({
  action: z.enum(SHARE_ACTIONS),
  slug: z.string(),
  version: z.string(),
  token: z.string(),
  confirmed: z.boolean(),
  assets: z.array(z.string()),
});
export type ShareDecision = z.infer<typeof ShareDecisionSchema>;

export const SHELF_VOTES = ['useful', 'save', 'known', 'shallow', 'later'] as const;
export type ShelfVoteValue = (typeof SHELF_VOTES)[number];

export const ShelfVoteSchema = z
  .object({
    digest: z.string().regex(/^[a-f0-9]{64}$/),
    revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    vote: z.enum(SHELF_VOTES).nullable(),
  })
  .strict();
export type ShelfVote = z.infer<typeof ShelfVoteSchema>;

export const ShelfVoteResponseSchema = z
  .object({
    revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  })
  .strict();
export type ShelfVoteResponse = z.infer<typeof ShelfVoteResponseSchema>;
