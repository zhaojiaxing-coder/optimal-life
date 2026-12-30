import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import {
  issueDataSchema,
  workFrontmatterSchema,
  type IssueData,
  type WorkFrontmatter,
} from '@/lib/schemas';

function parseFrontmatter(raw: string): { data: unknown; content: string } {
  const match = /^---\r?\n([\s\S]*?\r?\n)?---(?:\r?\n|$)/.exec(raw);
  if (!match) return { data: {}, content: raw };
  const parsed = parseYaml(match[1] ?? '');
  return {
    data: parsed ?? {},
    content: raw.slice(match[0].length),
  };
}

export interface ValidationResult {
  worksCount: number;
  issuesCount: number;
  errors: string[];
}

export async function validateRepositoryContent(
  rootDir: string,
): Promise<ValidationResult> {
  const errors: string[] = [];
  const worksDir = path.join(rootDir, 'apps/magazine/sites/demo/content/works');
  const issuesDir = path.join(rootDir, 'apps/magazine/sites/demo/content/issues');
  const publicDir = path.join(rootDir, 'apps/magazine/sites/demo/public');

  const workFiles = (await readdir(worksDir))
    .filter((f) => f.endsWith('.md'))
    .sort();
  const issueFiles = (await readdir(issuesDir))
    .filter((f) => f.endsWith('.json'))
    .sort();

  const worksBySlug = new Map<string, WorkFrontmatter>();

  for (const file of workFiles) {
    const fullPath = path.join(worksDir, file);
    const raw = await readFile(fullPath, 'utf8');
    let parsed: { data: unknown; content: string };
    try {
      parsed = parseFrontmatter(raw);
    } catch (err) {
      errors.push(`[work:${file}] YAML 头部解析失败: ${String(err)}`);
      continue;
    }
    const result = workFrontmatterSchema.safeParse(parsed.data);

    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(
          `[work:${file}] ${issue.path.join('.') || '(root)'}: ${issue.message}`,
        );
      }
      continue;
    }

    const data = result.data;
    const expectedSlug = path.basename(file, '.md');
    if (data.slug !== expectedSlug) {
      errors.push(
        `[work:${file}] slug "${data.slug}" 与文件名 "${expectedSlug}" 不一致`,
      );
    }

    if (worksBySlug.has(data.slug)) {
      errors.push(`[work:${file}] 重复的作品 slug "${data.slug}"`);
    } else {
      worksBySlug.set(data.slug, data);
    }

    // Check local media files exist in public/
    if (data.cover) {
      const assetPath = path.join(publicDir, data.cover.src);
      try {
        await stat(assetPath);
      } catch {
        errors.push(
          `[work:${file}] 封面图片不存在: ${data.cover.src}`,
        );
      }
    }

    for (const plate of data.photos) {
      const assetPath = path.join(publicDir, plate.src);
      try {
        await stat(assetPath);
      } catch {
        errors.push(
          `[work:${file}] 摄影图版 ${plate.id} 图片不存在: ${plate.src}`,
        );
      }
    }

    // Check body is non-empty for ready works
    if (data.status === 'ready' && parsed.content.trim().length < 40) {
      errors.push(`[work:${file}] 就绪稿件正文过短`);
    }
  }

  // Validate cross-work relatedWorks references
  for (const [slug, work] of worksBySlug.entries()) {
    for (const rel of work.relatedWorks) {
      if (rel.slug === slug) {
        errors.push(`[work:${slug}] relatedWorks 不得引用自身`);
      } else if (!worksBySlug.has(rel.slug)) {
        errors.push(
          `[work:${slug}] relatedWorks 引用了不存在的作品 "${rel.slug}"`,
        );
      }
    }
  }

  // Validate issues and their pinned references
  const seenIssueNumbers = new Set<number>();
  const seenPlannedDates = new Set<string>();
  const validIssues: IssueData[] = [];

  for (const file of issueFiles) {
    const fullPath = path.join(issuesDir, file);
    const raw = await readFile(fullPath, 'utf8');
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch (err) {
      errors.push(`[issue:${file}] JSON 解析失败: ${String(err)}`);
      continue;
    }

    const result = issueDataSchema.safeParse(json);
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(
          `[issue:${file}] ${issue.path.join('.') || '(root)'}: ${issue.message}`,
        );
      }
      continue;
    }

    const data = result.data;
    validIssues.push(data);

    if (seenIssueNumbers.has(data.issueNumber)) {
      errors.push(`[issue:${file}] 重复的期号 ${data.issueNumber}`);
    }
    seenIssueNumbers.add(data.issueNumber);

    if (seenPlannedDates.has(data.plannedDate)) {
      errors.push(`[issue:${file}] 重复的计划日 ${data.plannedDate}`);
    }
    seenPlannedDates.add(data.plannedDate);

    const slots = [
      ['leadWork', data.leadWork],
      ['knowledgeWork', data.knowledgeWork],
      ['discoveryWork', data.discoveryWork],
      ['artWork', data.artWork],
    ] as const;

    const usedSlugs = new Set<string>();
    for (const [slotName, slot] of slots) {
      if (!slot) continue;
      if (usedSlugs.has(slot.slug)) {
        errors.push(
          `[issue:${file}] 同一期内重复收录作品 "${slot.slug}"`,
        );
      }
      usedSlugs.add(slot.slug);

      const target = worksBySlug.get(slot.slug);
      if (!target) {
        errors.push(
          `[issue:${file}] ${slotName} 引用了不存在的作品 "${slot.slug}"`,
        );
        continue;
      }
      if (data.status === 'issued' && target.status !== 'ready') {
        errors.push(
          `[issue:${file}] 已发布期次的 ${slotName} 引用了非 ready 状态作品 "${slot.slug}" (${target.status})`,
        );
      }
      if (target.version !== slot.version) {
        errors.push(
          `[issue:${file}] ${slotName} 锁定版本 ${slot.version} 与作品 "${slot.slug}" 当前版本 ${target.version} 不符`,
        );
      }
    }
  }

  return {
    worksCount: worksBySlug.size,
    issuesCount: validIssues.length,
    errors,
  };
}

// CLI entry point
const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(new URL(import.meta.url).pathname);

if (isMain) {
  const rootDir = process.cwd();
  const res = await validateRepositoryContent(rootDir);
  if (res.errors.length > 0) {
    console.error('内容校验失败：');
    for (const err of res.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `内容校验通过：${res.worksCount} 篇作品、${res.issuesCount} 期样刊，所有署名、出处、本地图片与跨作品引用均有效。`,
  );
}
