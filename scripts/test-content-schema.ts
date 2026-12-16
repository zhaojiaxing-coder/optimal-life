import assert from 'node:assert/strict';
import {
  issueDataSchema,
  workFrontmatterSchema,
} from '../src/lib/schemas';

const baseValidWork = {
  slug: 'sample-research',
  version: '1.0',
  status: 'ready' as const,
  title: '样本研究标题',
  deck: '样本导语内容。',
  kind: 'research' as const,
  processingMode: 'independent_research' as const,
  topic: '科学',
  publishedAt: '2026-12-16',
  readingMinutes: 6,
  authors: [{ name: '测试作者' }],
  sources: [
    {
      title: 'Example Paper',
      url: 'https://example.org/paper',
      language: '英文',
      accessNote: '公开可读',
      verifiedAt: '2026-12-16',
    },
  ],
  revisionLog: [{ version: '1.0', date: '2026-12-16', summary: '初版' }],
};

// 1. Valid work passes
assert.equal(workFrontmatterSchema.safeParse(baseValidWork).success, true);

// 2. Missing authors must fail
assert.equal(
  workFrontmatterSchema.safeParse({ ...baseValidWork, authors: [] }).success,
  false,
);

// 3. Research work without sources must fail
assert.equal(
  workFrontmatterSchema.safeParse({ ...baseValidWork, sources: [] }).success,
  false,
);

// 4. External curated work without externalPrimaryUrl must fail
assert.equal(
  workFrontmatterSchema.safeParse({
    ...baseValidWork,
    kind: 'external_curated',
    processingMode: 'external_guide',
  }).success,
  false,
);

// 5. Photo story without photos must fail
assert.equal(
  workFrontmatterSchema.safeParse({
    ...baseValidWork,
    kind: 'photo_story',
    processingMode: 'photo_curation',
    photos: [],
  }).success,
  false,
);

// 6. Issue without leadWork must fail
assert.equal(
  issueDataSchema.safeParse({
    issueNumber: 1,
    issueCode: '第 01 期',
    plannedDate: '2026-12-16',
    issuedAt: '2026-12-16',
    status: 'issued',
    themeTitle: '测试主题',
    editorialNote: '编者按',
  }).success,
  false,
);

console.log('负向 Schema 校验断言全部通过（6/6）。');
