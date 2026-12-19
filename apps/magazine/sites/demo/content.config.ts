import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { issueDataSchema, workFrontmatterSchema } from '@/lib/schemas';

const works = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './apps/magazine/sites/demo/content/works' }),
  schema: workFrontmatterSchema,
});

const issues = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './apps/magazine/sites/demo/content/issues' }),
  schema: issueDataSchema,
});

export const collections = { works, issues };
