import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createLearningServer, MIME_TYPES, resolveFile } from '../../bin/serve';
import { COURSES, getCourseBySlug, getCourseStatsSummary } from '../../src/courses';
import { applyCourseEnrichment, findOrphanEnrichmentKeys } from '../../src/courses/enrich';
import { goCourse, GO_PROGRESS_STORAGE_KEY } from '../../src/courses/go';
import { parseInlineCode, parseQuestionPrompt, parseRichInline } from '../../src/courses/parser';
import {
  PYTHON_BACKUP_VIDEO_URL,
  PYTHON_MAIN_VIDEO_URL,
  PYTHON_PROGRESS_STORAGE_KEY,
  pythonCourse,
} from '../../src/courses/python';
import {
  CONTEXT_LABELS,
  PROFICIENCY_LABELS,
  PROFICIENCY_LEGEND,
  type LearningCourse,
} from '../../src/courses/types';
import { typescriptCourse, TYPESCRIPT_PROGRESS_STORAGE_KEY } from '../../src/courses/typescript';
import { playerUrl } from '../../src/courses/videos';
import { buildPreviewDoc, buildRunnerDoc } from '../../src/lib/playground';
import {
  createShikiClassTransformer,
  SHIKI_COLOR_CLASS_MAP,
  SHIKI_DEFAULT_BG,
  SHIKI_DEFAULT_FG,
  transformPreProperties,
  transformSpanProperties,
  unwrapBareTextSpans,
  type HastElement,
} from '../../src/lib/shiki-classes';
import {
  clearProgress,
  computeStats,
  emptyProgress,
  loadProgress,
  PROGRESS_SCHEMA_VERSION,
  saveProgress,
  setIdIncluded,
  updateAndSaveProgress,
  type StorageLike,
} from '../../src/lib/progress';

function requireItem<T>(item: T | null | undefined, message: string): T {
  assert.ok(item !== null && item !== undefined, message);
  return item;
}

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

function collectCourseText(course: LearningCourse): string {
  const chunks: string[] = [
    course.pageTitle,
    course.pageDescription,
    course.overview.kickerLabel,
    course.overview.title,
    course.overview.deck,
    course.overview.background,
    course.overview.studyNote,
    course.overview.goal,
    ...course.overview.boundaries,
    course.resourcesHeading,
    course.resourcesMeta,
    course.roadmapHeading,
    course.roadmapMeta,
    course.questionBankHeading,
    course.questionBankMeta,
    course.sidebarVideoNote,
  ];
  for (const r of course.resources) {
    chunks.push(r.title, r.note);
  }
  for (const b of course.basics) {
    chunks.push(b.title, b.question, b.watchFor, b.exercise, b.answer);
    if (b.goal) chunks.push(b.goal);
    if (b.mentalModel) chunks.push(...b.mentalModel);
    chunks.push(...b.explanation);
    for (const s of b.syntaxNotes ?? []) chunks.push(s.label, s.detail);
    for (const v of b.variants ?? []) {
      chunks.push(v.title, v.scenario, ...v.explanation);
      if (v.takeaway) chunks.push(v.takeaway);
      if (v.effect) chunks.push(v.effect);
    }
    for (const e of b.commonErrors ?? []) chunks.push(e.title, e.why, e.fixNote);
    for (const c of b.checks ?? []) chunks.push(c.prompt, c.explain);
    for (const p of b.practices ?? []) {
      chunks.push(p.prompt, p.answer);
      if (p.hint) chunks.push(p.hint);
      if (p.verifyCriteria) chunks.push(...p.verifyCriteria);
    }
  }
  for (const mod of course.modules) {
    chunks.push(mod.title, mod.focus, mod.checkpoint.title, ...mod.checkpoint.criteria);
    if (mod.projectLab) {
      chunks.push(mod.projectLab.title, mod.projectLab.scenario, ...mod.projectLab.steps, mod.projectLab.verify);
    }
    for (const topic of mod.topics) {
      chunks.push(topic.code, topic.title, topic.problem, topic.summary, topic.exercise, topic.answer, ...topic.tasks);
      if (topic.pitfall) chunks.push(topic.pitfall);
      if (topic.goal) chunks.push(topic.goal);
      if (topic.deepExplanation) chunks.push(...topic.deepExplanation);
      for (const s of topic.syntaxNotes ?? []) chunks.push(s.label, s.detail);
      for (const v of topic.variants ?? []) {
        chunks.push(v.title, v.scenario, ...v.explanation);
        if (v.takeaway) chunks.push(v.takeaway);
        if (v.effect) chunks.push(v.effect);
      }
      for (const e of topic.commonErrors ?? []) chunks.push(e.title, e.why, e.fixNote);
      for (const c of topic.checks ?? []) chunks.push(c.prompt, c.explain);
      for (const p of topic.practices ?? []) {
        chunks.push(p.prompt, p.answer);
        if (p.hint) chunks.push(p.hint);
        if (p.verifyCriteria) chunks.push(...p.verifyCriteria);
      }
      for (const link of topic.videoLinks) chunks.push(link.label);
    }
  }
  for (const s of course.questionSections) {
    chunks.push(s.title, s.description);
  }
  for (const q of course.questions) {
    chunks.push(q.prompt, q.answer);
    chunks.push(q.followUp);
  }
  return chunks.join('\n');
}

// 1. Multi-course registry checks
assert.deepEqual(
  COURSES.map((c) => c.slug),
  ['python', 'go', 'typescript'],
  '应注册 Python、Go、TypeScript 三门课程',
);
assert.equal(new Set(COURSES.map((c) => c.slug)).size, COURSES.length, '课程 slug 应唯一');
assert.equal(new Set(COURSES.map((c) => c.storageKey)).size, COURSES.length, '课程 storageKey 应唯一');
assert.equal(getCourseBySlug('python'), pythonCourse);
assert.equal(getCourseBySlug('go'), goCourse);
assert.equal(getCourseBySlug('typescript'), typescriptCourse);
assert.equal(getCourseBySlug('non-existent'), undefined);

// 入门课的先修顺序、可独立运行的例子和逐节视频是产品要求。原有进阶课的 ID 与进度仍然独立计数。
for (const course of COURSES) {
  const ids = course.basics.map((lesson) => lesson.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids[0], 'print');
  assert.equal(ids.at(-1), 'receipt');
  const required = ['variables', 'types', 'compare', 'if', 'for', 'function'];
  let index = 0;
  for (const id of required) {
    assert.ok(ids.indexOf(id) > index, `${course.slug} 缺少基础课或先修顺序有误 ${id}`);
    index = ids.indexOf(id);
  }
  for (const lesson of course.basics) {
    assert.match(lesson.id, /^[a-z][a-z-]+$/);
    assert.ok(!course.modules.some((m) => m.topics.some((t) => t.id === 'basic-' + lesson.id)));
    assert.ok(lesson.code && lesson.output && lesson.explanation.length >= 2 && lesson.exercise && lesson.answer);
    assert.ok(lesson.watchFor && playerUrl(lesson.video.url));
    assert.ok(lesson.video.label.includes('P' + new URL(lesson.video.url).searchParams.get('p')));
    assert.ok(lesson.goal && (lesson.mentalModel?.length ?? 0) >= 1, `${course.slug}/basic-${lesson.id} 缺少目标或心智模型`);
    assert.ok((lesson.variants?.length ?? 0) >= 1 && (lesson.commonErrors?.length ?? 0) >= 1, `${course.slug}/basic-${lesson.id} 缺少变体或报错对照`);
    assert.ok((lesson.checks?.length ?? 0) >= 1 && (lesson.practices?.length ?? 0) >= 1, `${course.slug}/basic-${lesson.id} 缺少即时自测或分层练习`);
    for (const c of lesson.checks ?? []) {
      if (c.kind === 'choice') {
        assert.ok(c.options && c.options.length >= 2, `${course.slug}/${c.id} 选择题至少需要 2 个选项`);
        assert.equal(new Set(c.options).size, c.options.length, `${course.slug}/${c.id} 选择题存在重复选项`);
        assert.ok(c.options.includes(c.answer), `${course.slug}/${c.id} 选择题答案不在选项中`);
      }
    }
    for (const js of [lesson.runnableJs, ...(lesson.variants ?? []).map((v) => v.runnableJs)]) {
      if (js) {
        assert.doesNotThrow(() => new Function(js), `${course.slug}/basic-${lesson.id} runnableJs 存在语法错误`);
      }
    }
    for (const v of lesson.variants ?? []) {
      if (v.previewHtml) {
        assert.doesNotMatch(v.previewHtml, /<script/i, `${course.slug}/basic-${lesson.id} 变体预览 HTML 禁止包含脚本`);
        assert.doesNotMatch(v.previewHtml, /\bon[a-z]+\s*=/i, `${course.slug}/basic-${lesson.id} 变体预览 HTML 禁止内联事件属性`);
        assert.doesNotMatch(v.previewHtml, /javascript:/i, `${course.slug}/basic-${lesson.id} 变体预览 HTML 禁止 javascript: URL`);
      }
    }
  }
  const allCheckIds = [
    ...course.basics.flatMap((b) => (b.checks ?? []).map((c) => c.id)),
    ...course.modules.flatMap((m) => m.topics.flatMap((t) => (t.checks ?? []).map((c) => c.id))),
  ];
  assert.equal(new Set(allCheckIds).size, allCheckIds.length, `${course.slug} 即时自测 ID 应唯一`);
  assert.ok(course.setup, `${course.slug} 应提供环境说明`);
  for (const mod of course.modules) {
    assert.ok(mod.projectLab, `${course.slug}/${mod.id} 应提供模块动手小工程`);
    for (const topic of mod.topics) {
      assert.ok(topic.goal && (topic.deepExplanation?.length ?? 0) >= 2, `${course.slug}/${topic.code} 缺少目标或深度讲解`);
      if (topic.codeExample.previewHtml) {
        assert.doesNotMatch(topic.codeExample.previewHtml, /<script/i, `${course.slug}/${topic.code} 预览 HTML 禁止包含脚本`);
        assert.doesNotMatch(topic.codeExample.previewHtml, /\bon[a-z]+\s*=/i, `${course.slug}/${topic.code} 预览 HTML 禁止内联事件属性`);
        assert.doesNotMatch(topic.codeExample.previewHtml, /javascript:/i, `${course.slug}/${topic.code} 预览 HTML 禁止 javascript: URL`);
      }
      for (const v of topic.variants ?? []) {
        if (v.previewHtml) {
          assert.doesNotMatch(v.previewHtml, /<script/i, `${course.slug}/${topic.code} 变体预览 HTML 禁止包含脚本`);
          assert.doesNotMatch(v.previewHtml, /\bon[a-z]+\s*=/i, `${course.slug}/${topic.code} 变体预览 HTML 禁止内联事件属性`);
          assert.doesNotMatch(v.previewHtml, /javascript:/i, `${course.slug}/${topic.code} 变体预览 HTML 禁止 javascript: URL`);
        }
      }
      for (const js of [topic.codeExample.runnableJs, ...(topic.variants ?? []).map((v) => v.runnableJs)]) {
        if (js) {
          assert.doesNotThrow(() => new Function(js), `${course.slug}/${topic.code} runnableJs 存在语法错误`);
        }
      }
      for (const c of topic.checks ?? []) {
        if (c.kind === 'choice') {
          assert.ok(c.options && c.options.length >= 2, `${course.slug}/${c.id} 选择题至少需要 2 个选项`);
          assert.equal(new Set(c.options).size, c.options.length, `${course.slug}/${c.id} 选择题存在重复选项`);
          assert.ok(c.options.includes(c.answer), `${course.slug}/${c.id} 选择题答案不在选项中`);
        }
      }
    }
  }
}
const pyTuple = requireItem(pythonCourse.basics.find((l) => l.id === 'tuple'), '缺少 Python tuple 基础课');
assert.ok(pyTuple.title.includes('元组'));
const pyFor = requireItem(pythonCourse.basics.find((l) => l.id === 'for'), '缺少 Python for 基础课');
assert.ok(requireItem(pyFor.trace, 'Python for 基础课缺少 trace').rows.length > 0);
assert.match(requireItem(playerUrl('https://www.bilibili.com/video/BV1Jgf6YvE8e/?p=20'), 'playerUrl 应解析分集链接'), /bvid=BV1Jgf6YvE8e&p=20&/);
assert.match(requireItem(playerUrl('https://www.bilibili.com/video/BV1Jgf6YvE8e/'), 'playerUrl 应解析无分集链接'), /&p=1&/);
assert.equal(playerUrl('https://www.bilibili.com.example.org/video/BV1Jgf6YvE8e/'), null);
assert.equal(playerUrl('https://www.bilibili.com/video/BV1Jgf6YvE8e/?p=0'), null);

assert.deepEqual(getCourseStatsSummary(pythonCourse), {
  moduleCount: 4,
  topicCount: 19,
  questionCount: 45,
});
assert.deepEqual(getCourseStatsSummary(goCourse), {
  moduleCount: 4,
  topicCount: 18,
  questionCount: 36,
});
assert.deepEqual(getCourseStatsSummary(typescriptCourse), {
  moduleCount: 6,
  topicCount: 30,
  questionCount: 58,
});

// 2. Dual-dimension taxonomy & schedule-free checks across every course
const validProficiencies = new Set<string>(PROFICIENCY_LABELS);
const validContexts = new Set<string>(CONTEXT_LABELS);
const FORBIDDEN_SCHEDULE_RE =
  /第[0-9一二三四]周|四周路线|每天约|每天\s*\d+\s*小时|\d+\s*小时速览|3\s*小时超快速|26\s*天|\bweek-\d\b|\bday-\d\b/i;
const FORBIDDEN_LEGACY_LABEL_RE = /暂缓|\[基础\]|\[常见\]|\[工程\]|\[场景\]/;
const FORBIDDEN_META_PROCESS_RE = /不编造|虚构|不承诺|不标注具体时长|固定排期/;
const BILIBILI_PART_URL_RE = /^https:\/\/www\.bilibili\.com\/video\/BV[0-9A-Za-z]+\/\?p=[1-9]\d*$/;
const SEARCH_PAGE_URL_RE = /search\.bilibili\.com|nowcoder\.com\/search/i;

assert.ok(
  requireItem(PROFICIENCY_LEGEND.find((i) => i.label === '必会'), '缺少必会定义').description.includes('能讲、读、写'),
  '必会定义应为能讲、读、写',
);
assert.ok(
  requireItem(PROFICIENCY_LEGEND.find((i) => i.label === '熟悉'), '缺少熟悉定义').description.includes('能读、查文档改'),
  '熟悉定义应为能读、查文档改',
);
assert.ok(
  requireItem(PROFICIENCY_LEGEND.find((i) => i.label === '了解'), '缺少了解定义').description.includes('认得概念知道用途'),
  '了解定义应为认得概念知道用途',
);

for (const course of COURSES) {
  const allTopics = course.modules.flatMap((m) => m.topics);
  const topicIds = new Set(allTopics.map((t) => t.id));
  assert.equal(topicIds.size, allTopics.length, `${course.slug} 知识点 ID 应唯一`);
  const topicCodes = new Set(allTopics.map((t) => t.code));
  assert.equal(topicCodes.size, allTopics.length, `${course.slug} 知识点编码应唯一`);

  const questionIds = new Set(course.questions.map((q) => q.id));
  assert.equal(questionIds.size, course.questions.length, `${course.slug} 题目 ID 应唯一`);

  for (const mod of course.modules) {
    assert.ok(mod.checkpoint.criteria.length > 0, `${course.slug}/${mod.id} 应包含阶段自检标准`);
    for (const topic of mod.topics) {
      assert.ok(
        validProficiencies.has(topic.proficiency),
        `${course.slug}/${topic.id} 掌握程度标签非法: ${topic.proficiency}`,
      );
      assert.equal(
        new Set(topic.contexts).size,
        topic.contexts.length,
        `${course.slug}/${topic.id} 语境标签不应重复`,
      );
      for (const ctx of topic.contexts) {
        assert.ok(validContexts.has(ctx), `${course.slug}/${topic.id} 语境标签非法: ${ctx}`);
      }
      for (const qid of topic.questions) {
        assert.ok(questionIds.has(qid), `${course.slug}/${topic.id} 引用了不存在的题目 ${qid}`);
      }
    }
  }

  for (const q of course.questions) {
    assert.ok(
      validProficiencies.has(q.proficiency),
      `${course.slug}/${q.id} 掌握程度标签非法: ${q.proficiency}`,
    );
    assert.equal(
      new Set(q.contexts).size,
      q.contexts.length,
      `${course.slug}/${q.id} 语境标签不应重复`,
    );
    for (const ctx of q.contexts) {
      assert.ok(validContexts.has(ctx), `${course.slug}/${q.id} 语境标签非法: ${ctx}`);
    }
    assert.ok(q.prompt.trim().length > 0, `${course.slug}/${q.id} 题干不能为空`);
    assert.ok(q.answer.trim().length > 0, `${course.slug}/${q.id} 参考要点不能为空`);
    assert.ok(q.followUp.trim().length > 0, `${course.slug}/${q.id} 追问不能为空`);
  }

  const trimmedFollowUps = course.questions.map((q) => q.followUp.trim());
  assert.equal(
    new Set(trimmedFollowUps).size,
    course.questions.length,
    `${course.slug} 单门课追问不应有完全重复`,
  );

  const sectionQuestionIds = course.questionSections.flatMap((s) => s.questionIds);
  assert.equal(
    sectionQuestionIds.length,
    course.questions.length,
    `${course.slug} 题库分组应覆盖全部题目`,
  );
  assert.equal(
    new Set(sectionQuestionIds).size,
    course.questions.length,
    `${course.slug} 题库分组不应有重复题目`,
  );
  for (const qid of sectionQuestionIds) {
    assert.ok(questionIds.has(qid), `${course.slug} 分组引用了不存在的题目 ${qid}`);
  }

  // Disclaimer checks
  assert.ok(
    course.overview.boundaries.some((b) => b.includes('不代表任何特定公司的真题')),
    `${course.slug} 应明确题库为通用学习要点而非特定公司真题`,
  );

  // Video part links & traceable public sources
  const communityRefs = course.resources.filter((r) => r.category === 'community');
  const communityHosts = new Set(communityRefs.filter((r) => /Q\d+/.test(r.note)).map((r) => new URL(r.url).hostname));
  assert.ok(
    communityHosts.size >= 2,
    `${course.slug} 应至少包含 2 个不同网站的公开题单来源`,
  );
  for (const r of course.resources) {
    assert.equal(
      SEARCH_PAGE_URL_RE.test(r.url),
      false,
      `${course.slug} 资源不应继续依赖检索页 URL: ${r.url}`,
    );
    if (r.category === 'official' || r.category === 'community') {
      assert.equal(
        new URL(r.url).protocol,
        'https:',
        `${course.slug} official/community 资源必须使用 https://: ${r.url}`,
      );
    }
  }
  for (const r of communityRefs) {
    for (const match of r.note.matchAll(/Q\d+/g)) {
      assert.ok(
        questionIds.has(match[0]),
        `${course.slug} 来源注释引用了不存在的本地题号 ${match[0]}: ${r.title}`,
      );
    }
  }
  for (const link of course.sidebarVideoLinks) {
    assert.equal(
      SEARCH_PAGE_URL_RE.test(link.url),
      false,
      `${course.slug} 侧栏不应继续依赖检索页 URL: ${link.url}`,
    );
  }
  // 进阶课和入门课一样，每节都应有可读的例子、能核对的结果、视频和变式练习。
  for (const topic of allTopics) {
    const sample = topic.codeExample;
    assert.ok(topic.problem.trim() && topic.summary.trim(), `${topic.id} 缺少引导问题或解释`);
    assert.ok(topic.exercise.trim() && topic.answer.trim(), `${topic.id} 缺少练习或核对答案`);
    assert.ok(sample.language && sample.caption.trim() && sample.code.trim(), `${topic.id} 代码示例不完整`);
    assert.notEqual('output' in sample, 'effect' in sample);
    assert.ok(('output' in sample ? sample.output : sample.effect).trim(), `${topic.id} 示例缺少结果`);
    assert.ok(topic.questions.length > 0 && topic.videoLinks.length > 0, `${topic.id} 缺少自测或配套视频`);
    for (const video of topic.videoLinks) {
      assert.match(video.url, BILIBILI_PART_URL_RE, `${topic.id} 视频地址有误`);
      assert.ok(playerUrl(video.url));
      assert.ok(video.label.includes('P' + new URL(video.url).searchParams.get('p')));
    }
  }

  const linked = new Set(allTopics.flatMap((topic) => topic.questions));
  assert.deepEqual(
    [...questionIds].filter((id) => !linked.has(id)),
    [],
    `${course.slug} 每道自测题都应有对应的进阶课`,
  );

  // Schedule-free, legacy taxonomy & authoring-process wording guards
  const text = collectCourseText(course);
  assert.doesNotMatch(text, /\bJava\b/, '课程内容应直接解释当前语言');
  assert.equal(
    FORBIDDEN_SCHEDULE_RE.test(text),
    false,
    `${course.slug} 不应包含周/天/小时排期表述`,
  );
  assert.equal(
    FORBIDDEN_LEGACY_LABEL_RE.test(text),
    false,
    `${course.slug} 不应包含旧四档标签或 [暂缓]`,
  );
  assert.equal(
    FORBIDDEN_META_PROCESS_RE.test(text),
    false,
    `${course.slug} 不应包含制作过程措辞`,
  );
}

// 3. Course-specific scope & accuracy checks
// Python
const pyQ33 = requireItem(pythonCourse.questions.find((q) => q.id === 'Q33'), '缺少 Python Q33');
assert.ok(pyQ33.answer.includes('阻塞当前线程和事件循环'), 'Python Q33 应明确阻塞事件循环');
const pyQ35 = requireItem(pythonCourse.questions.find((q) => q.id === 'Q35'), '缺少 Python Q35');
assert.ok(pyQ35.answer.includes('默认 CPython 构建'), 'Python Q35 应区分默认 CPython 构建');
assert.ok(pyQ35.answer.includes('可选 free-threaded 构建'), 'Python Q35 应明确 free-threaded 是可选构建');
assert.ok(
  pythonCourse.resources.some((r) => r.category === 'main-video' && r.url === PYTHON_MAIN_VIDEO_URL),
  'Python 应包含 Bilibili 主视频入口',
);
assert.ok(
  pythonCourse.resources.some((r) => r.category === 'backup-video' && r.url === PYTHON_BACKUP_VIDEO_URL),
  'Python 应包含 Bilibili 备用视频入口',
);
assert.ok(
  pythonCourse.modules.some((m) => m.title.includes('FastAPI')),
  'Python 应包含 FastAPI Web 主线模块',
);
const py11 = requireItem(
  pythonCourse.modules.flatMap((m) => m.topics).find((t) => t.code === 'PY-11'),
  '缺少 PY-11',
);
assert.ok(
  py11.codeExample.code.includes('@app.get("/orders/{order_id}"') &&
    py11.codeExample.code.includes('Depends(get_session)') &&
    py11.codeExample.code.includes('HTTPException') &&
    py11.codeExample.code.includes('404'),
  'Python FastAPI 示例应含装饰器、依赖、异常与具体输入输出',
);

// Go: net/http module precedes Gin module, with equivalent route examples
const netHttpModIdx = goCourse.modules.findIndex((m) => m.title.includes('net/http'));
const ginModIdx = goCourse.modules.findIndex((m) => m.title.includes('Gin'));
assert.ok(netHttpModIdx >= 0 && ginModIdx > netHttpModIdx, 'Go 课程应先学标准库 net/http，再学 Gin');
const go12 = requireItem(goCourse.modules.flatMap((m) => m.topics).find((t) => t.id === 'go-12'), '缺少 go-12');
const go15 = requireItem(goCourse.modules.flatMap((m) => m.topics).find((t) => t.id === 'go-15'), '缺少 go-15');
assert.ok(
  go12.codeExample.caption.includes('Go 1.22+') &&
    go12.codeExample.code.includes('PathValue("id")'),
  'Go net/http 示例应标明 Go 1.22+ 并使用 PathValue',
);
assert.ok(
  go15.codeExample.code.includes('c.Param("id")') && go15.codeExample.code.includes('/orders/:id'),
  'Go Gin 示例应提供等价 /orders/:id 路由',
);
assert.ok(
  goCourse.questions.some((q) => q.id === 'Q36' && q.prompt.includes('MyErr')),
  'Go 应包含 typed-nil 接口陷阱代码题',
);

// TypeScript: HTML/CSS prerequisite first, coordinated form/CSS/DOM examples, reading-first Vue 3 & React modules
assert.ok(
  requireItem(typescriptCourse.modules[0], 'TypeScript 缺少首个模块').title.includes('HTML/CSS'),
  'TypeScript 首个模块应为 HTML/CSS 前置导览',
);
const tsTopics = typescriptCourse.modules.flatMap((m) => m.topics);
const ts02 = requireItem(tsTopics.find((t) => t.id === 'ts-02'), '缺少 ts-02');
const ts03 = requireItem(tsTopics.find((t) => t.id === 'ts-03'), '缺少 ts-03');
const ts05 = requireItem(tsTopics.find((t) => t.id === 'ts-05'), '缺少 ts-05');
const ts14 = requireItem(tsTopics.find((t) => t.id === 'ts-14'), '缺少 ts-14');
const ts21 = requireItem(tsTopics.find((t) => t.id === 'ts-21'), '缺少 ts-21');
const ts25 = requireItem(tsTopics.find((t) => t.id === 'ts-25'), '缺少 ts-25');
assert.ok(
  ts02.codeExample.code.includes('id="order-form"') &&
    ts03.codeExample.code.includes('.order-form.is-loading') &&
    ts05.codeExample.code.includes("querySelector('#order-form')"),
  'TypeScript 课程应提供相互对应的 HTML 表单、CSS 状态选择器与 DOM 事件示例',
);
assert.ok(
  ts14.codeExample.code.includes('OrderResult') && ts14.codeExample.code.includes('switch (r.status)'),
  'TypeScript 课程应提供可辨识联合与类型收窄短例',
);
const vueModIdx = typescriptCourse.modules.findIndex((m) => m.title.includes('Vue 3'));
const reactModIdx = typescriptCourse.modules.findIndex((m) => m.title.includes('React'));
const compareModIdx = typescriptCourse.modules.findIndex((m) => m.title.includes('双框架对照'));
assert.ok(
  vueModIdx === 3 && reactModIdx === 4 && compareModIdx === 5,
  'TypeScript 课程应按顺序包含 Vue 3、React 与双框架对照/AI 代码审阅模块',
);
const frameworkModuleIds = new Set(['ts-mod-4', 'ts-mod-5', 'ts-mod-6']);
const frameworkTopics = typescriptCourse.modules
  .filter((m) => frameworkModuleIds.has(m.id))
  .flatMap((m) => m.topics);
assert.equal(frameworkTopics.length, 14, '应包含 14 个 Vue 3 / React 与对照审阅知识点');
assert.ok(
  frameworkTopics.every((t) => t.proficiency === '熟悉' || t.proficiency === '了解'),
  'Vue/React 与对照模块面向读懂和审阅 AI 代码，不应标注为要求手写的「必会」',
);
const frameworkSectionIds = new Set(['ts-sec-e', 'ts-sec-f', 'ts-sec-g']);
const frameworkQuestionIds = new Set(
  typescriptCourse.questionSections
    .filter((s) => frameworkSectionIds.has(s.id))
    .flatMap((s) => s.questionIds),
);
const frameworkQuestions = typescriptCourse.questions.filter((q) => frameworkQuestionIds.has(q.id));
assert.equal(frameworkQuestions.length, 22, '应包含 22 道 Vue 3 / React 与对照审阅自测题');
assert.ok(
  frameworkQuestions.every((q) => q.proficiency === '熟悉' || q.proficiency === '了解'),
  'Vue/React 与对照题库应定位为「熟悉」或「了解」',
);
assert.equal(
  /Vue\s*2|选项式\s*API|Options\s*API|React\.Component|类组件|forwardRef|withDefaults|3\.0–3\.4/i.test(
    collectCourseText(typescriptCourse),
  ),
  false,
  'TypeScript 课程应聚焦 2026 主流写法，不应保留 Vue 2、React 类组件、forwardRef 或 Vue 3.0–3.4 旧写法',
);
assert.ok(
  ts21.codeExample.code.includes('AbortController') &&
    ts25.codeExample.code.includes('AbortController'),
  'Vue 3 与 React 异步示例均应演示 AbortController 竞态清理',
);
assert.ok(
  typescriptCourse.questions.some((q) => q.id === 'Q45' && q.prompt.includes('v-for')) &&
    typescriptCourse.questions.some((q) => q.id === 'Q54' && q.prompt.includes('items.push')),
  '应包含 Vue 3（Q45）与 React（Q54）AI 代码诊断题',
);
assert.ok(
  typescriptCourse.overview.boundaries.some((item) => item.includes('审阅 AI 代码')),
  'TypeScript 阅读说明应明确 Vue/React 以读懂原理与审阅 AI 代码为主',
);

// 4. Safe prompt/code parser checks
const pyQ44 = requireItem(pythonCourse.questions.find((q) => q.id === 'Q44'), '缺少 Python Q44');
const pyQ44Blocks = parseQuestionPrompt(pyQ44.prompt);
assert.equal(pyQ44Blocks.length, 2);
const [rawPyQ44Text, rawPyQ44Code] = pyQ44Blocks;
const pyQ44Text = requireItem(rawPyQ44Text, 'Q44 缺少文本段');
const pyQ44Code = requireItem(rawPyQ44Code, 'Q44 缺少代码段');
assert.equal(pyQ44Text.kind, 'text');
assert.equal(pyQ44Code.kind, 'code');
assert.equal(pyQ44Code.language, 'python');
assert.ok(pyQ44Code.content.includes('funcs = [lambda: i for i in range(3)]'));

const inlineSegments = parseInlineCode('比较 `==` 和 `is` 的区别');
assert.deepEqual(inlineSegments, [
  { kind: 'text', content: '比较 ' },
  { kind: 'code', content: '==' },
  { kind: 'text', content: ' 和 ' },
  { kind: 'code', content: 'is' },
  { kind: 'text', content: ' 的区别' },
]);

const xssSegments = parseInlineCode('测试 `<script>alert(1)</script>` 与 <b>tag</b>');
assert.deepEqual(xssSegments, [
  { kind: 'text', content: '测试 ' },
  { kind: 'code', content: '<script>alert(1)</script>' },
  { kind: 'text', content: ' 与 <b>tag</b>' },
]);

assert.deepEqual(
  parseRichInline('先看 **关键 `code` 点**，再核对 `a < b` 与 <b>raw</b>。'),
  [
    { kind: 'text', content: '先看 ' },
    { kind: 'strong', content: '关键 `code` 点' },
    { kind: 'text', content: '，再核对 ' },
    { kind: 'code', content: 'a < b' },
    { kind: 'text', content: ' 与 <b>raw</b>。' },
  ],
);

// Enrichment orphan key detection (real courses already pass applyCourseEnrichment at import time)
assert.deepEqual(
  findOrphanEnrichmentKeys(pythonCourse, {
    moduleLabs: { 'missing-mod': { title: 't', scenario: 's', steps: ['1'], verify: 'v' } },
    topics: { 'missing-topic': { goal: 'g' } },
  }),
  { moduleLabs: ['missing-mod'], topics: ['missing-topic'] },
);
assert.throws(
  () =>
    applyCourseEnrichment(pythonCourse, {
      moduleLabs: { 'missing-mod': { title: 't', scenario: 's', steps: ['1'], verify: 'v' } },
      topics: { 'missing-topic': { goal: 'g' } },
    }),
  /unmatched keys/,
);

// Playground HTML/JS document builders
const runnerDoc = buildRunnerDoc('console.log("</script><img src=x>");\u2028', 'tok<1>');
assert.match(runnerDoc, /http-equiv="Content-Security-Policy"/);
assert.match(runnerDoc, /default-src 'none'; script-src 'unsafe-inline'/);
assert.doesNotMatch(runnerDoc, /<\/script><img/);
assert.ok(runnerDoc.includes('\\u003c/script>'));
assert.ok(runnerDoc.includes('tok\\u003c1>'));
assert.doesNotMatch(runnerDoc, /new Function/);

const previewDoc = buildPreviewDoc('<!doctype html><html><head><title>x</title></head><body>ok</body></html>');
assert.ok(previewDoc.startsWith('<!doctype html>'));
assert.match(previewDoc, /<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:"><title>x<\/title>/);
const previewFragmentDoc = buildPreviewDoc('<div>hi</div>');
assert.match(previewFragmentDoc, /http-equiv="Content-Security-Policy"/);

// 5. Parameterized progress helper checks & per-course isolation
const pyTopicIds = new Set(pythonCourse.modules.flatMap((m) => m.topics.map((t) => t.id)));
const pyQuestionIds = new Set(pythonCourse.questions.map((q) => q.id));
const goTopicIds = new Set(goCourse.modules.flatMap((m) => m.topics.map((t) => t.id)));
const goQuestionIds = new Set(goCourse.questions.map((q) => q.id));
const tsTopicIds = new Set(typescriptCourse.modules.flatMap((m) => m.topics.map((t) => t.id)));
const tsQuestionIds = new Set(typescriptCourse.questions.map((q) => q.id));

// The existing Python store uses stable progress IDs. Presentation codes follow the new syllabus.
const priorPython = createMemoryStorage({
  'ol:learn:python:v1': JSON.stringify({
    completedLessons: ['day-1', 'day-6', 'day-15', 'day-16'],
    masteredQuestions: ['Q1', 'Q44'],
  }),
});
const resumed = loadProgress(priorPython, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds);
assert.deepEqual(resumed.progress.masteredQuestions, ['Q1', 'Q44']);
assert.deepEqual(
  pythonCourse.modules.flatMap((m) =>
    m.topics.filter((t) => resumed.progress.completedLessons.includes(t.id)).map((t) => t.code),
  ),
  ['PY-01', 'PY-11', 'PY-12'],
  '旧版名称绑定、HTTP 校验和依赖管理应恢复，已移除的复盘项不应被当成新知识点',
);

const mem = createMemoryStorage();
assert.deepEqual(
  saveProgress(mem, PYTHON_PROGRESS_STORAGE_KEY, {
    completedLessons: ['day-1', 'day-2'],
    masteredQuestions: ['Q1', 'Q35'],
  }),
  { ok: true, error: null },
);
assert.deepEqual(
  saveProgress(mem, GO_PROGRESS_STORAGE_KEY, {
    completedLessons: ['go-01'],
    masteredQuestions: ['Q36'],
  }),
  { ok: true, error: null },
);

assert.deepEqual(loadProgress(mem, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds).progress, {
  schemaVersion: PROGRESS_SCHEMA_VERSION,
  completedLessons: ['day-1', 'day-2'],
  masteredQuestions: ['Q1', 'Q35'],
});
assert.deepEqual(loadProgress(mem, GO_PROGRESS_STORAGE_KEY, goTopicIds, goQuestionIds).progress, {
  schemaVersion: PROGRESS_SCHEMA_VERSION,
  completedLessons: ['go-01'],
  masteredQuestions: ['Q36'],
});
assert.deepEqual(
  loadProgress(mem, TYPESCRIPT_PROGRESS_STORAGE_KEY, tsTopicIds, tsQuestionIds).progress,
  { schemaVersion: PROGRESS_SCHEMA_VERSION, completedLessons: [], masteredQuestions: [] },
);
assert.equal(
  JSON.parse(requireItem(mem.getItem(PYTHON_PROGRESS_STORAGE_KEY), '缺少已保存的 Python 进度')).schemaVersion,
  PROGRESS_SCHEMA_VERSION,
  '保存时应写入 schemaVersion: 1',
);

// Filters stale/invalid/duplicate IDs
const dirty = createMemoryStorage({
  [PYTHON_PROGRESS_STORAGE_KEY]: JSON.stringify({
    completedLessons: ['day-1', 'day-999', 42, 'day-1'],
    masteredQuestions: ['Q2', 'Q999', null, 'Q2'],
  }),
});
const cleaned = loadProgress(dirty, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds);
assert.equal(cleaned.storageError, null);
assert.deepEqual(cleaned.progress, {
  schemaVersion: PROGRESS_SCHEMA_VERSION,
  completedLessons: ['day-1'],
  masteredQuestions: ['Q2'],
});

// Corrupt JSON returns accessible error, corrupt=true, and empty progress
const corrupt = createMemoryStorage({ [PYTHON_PROGRESS_STORAGE_KEY]: '{not-json' });
const corruptLoaded = loadProgress(corrupt, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds);
assert.equal(corruptLoaded.corrupt, true);
assert.ok(corruptLoaded.storageError && corruptLoaded.storageError.includes('损坏'));
assert.deepEqual(corruptLoaded.progress, {
  schemaVersion: PROGRESS_SCHEMA_VERSION,
  completedLessons: [],
  masteredQuestions: [],
});
const emptyCorruptStore = createMemoryStorage({ [PYTHON_PROGRESS_STORAGE_KEY]: '' });
assert.equal(
  loadProgress(emptyCorruptStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds).corrupt,
  true,
  '已存在的空字符串不是缺失值，应按损坏 JSON 保护',
);

// Non-object JSON values & invalid field types also mark corrupt=true
const arrayStore = createMemoryStorage({ [PYTHON_PROGRESS_STORAGE_KEY]: '["day-1"]' });
assert.equal(loadProgress(arrayStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds).corrupt, true);
const nullJsonStore = createMemoryStorage({ [PYTHON_PROGRESS_STORAGE_KEY]: 'null' });
assert.equal(loadProgress(nullJsonStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds).corrupt, true);
for (const badPayload of [
  { completedLessons: 'bad', masteredQuestions: [] },
  { completedLessons: [], masteredQuestions: 123 },
  { completedLessons: {}, masteredQuestions: [] },
  { schemaVersion: 99, completedLessons: [], masteredQuestions: [] },
  {},
]) {
  const badStore = createMemoryStorage({ [PYTHON_PROGRESS_STORAGE_KEY]: JSON.stringify(badPayload) });
  const loadedBad = loadProgress(badStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds);
  assert.equal(loadedBad.corrupt, true, `无效字段类型应标为 corrupt: ${JSON.stringify(badPayload)}`);
  assert.equal(badStore.getItem(PYTHON_PROGRESS_STORAGE_KEY), JSON.stringify(badPayload));
}

// Updating while corrupt keeps local state but refuses to overwrite original raw value
const corruptUpdate = updateAndSaveProgress(
  corrupt,
  PYTHON_PROGRESS_STORAGE_KEY,
  corruptLoaded.progress,
  corruptLoaded.corrupt,
  { kind: 'lesson', id: 'day-1', active: true },
  pyTopicIds,
  pyQuestionIds,
);
assert.equal(corruptUpdate.ok, false);
assert.equal(corruptUpdate.corrupt, true);
assert.deepEqual(corruptUpdate.progress.completedLessons, ['day-1']);
assert.equal(corrupt.getItem(PYTHON_PROGRESS_STORAGE_KEY), '{not-json', '损坏原值不应被自动覆盖');

// Multi-tab concurrent update merges latest stored state with current mutation
const sharedStore = createMemoryStorage();
const tabAInitial = loadProgress(sharedStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds);
const tabBInitial = loadProgress(sharedStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds);
const tabAResult = updateAndSaveProgress(
  sharedStore,
  PYTHON_PROGRESS_STORAGE_KEY,
  tabAInitial.progress,
  false,
  { kind: 'lesson', id: 'day-1', active: true },
  pyTopicIds,
  pyQuestionIds,
);
assert.equal(tabAResult.ok, true);
const tabBResult = updateAndSaveProgress(
  sharedStore,
  PYTHON_PROGRESS_STORAGE_KEY,
  tabBInitial.progress,
  false,
  { kind: 'lesson', id: 'day-2', active: true },
  pyTopicIds,
  pyQuestionIds,
);
assert.equal(tabBResult.ok, true);
assert.deepEqual(
  tabBResult.progress.completedLessons,
  ['day-1', 'day-2'],
  '标签页 B 写入前应合并标签页 A 已保存的进度',
);
assert.deepEqual(
  loadProgress(sharedStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds).progress.completedLessons,
  ['day-1', 'day-2'],
);

// Mid-session external corruption also triggers protection instead of overwriting
sharedStore.setItem(PYTHON_PROGRESS_STORAGE_KEY, '{broken-by-other-tab');
const midCorrupt = updateAndSaveProgress(
  sharedStore,
  PYTHON_PROGRESS_STORAGE_KEY,
  tabBResult.progress,
  false,
  { kind: 'question', id: 'Q1', active: true },
  pyTopicIds,
  pyQuestionIds,
);
assert.equal(midCorrupt.ok, false);
assert.equal(midCorrupt.corrupt, true);
assert.equal(sharedStore.getItem(PYTHON_PROGRESS_STORAGE_KEY), '{broken-by-other-tab');

// Null & throwing storage are NOT marked corrupt
const nullLoaded = loadProgress(null, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds);
assert.ok(nullLoaded.storageError);
assert.equal(nullLoaded.corrupt, false);
assert.equal(saveProgress(null, PYTHON_PROGRESS_STORAGE_KEY, cleaned.progress).ok, false);
assert.equal(clearProgress(null, PYTHON_PROGRESS_STORAGE_KEY).ok, false);

const throwing: StorageLike = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('SecurityError');
  },
};
const throwLoaded = loadProgress(throwing, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds);
assert.ok(throwLoaded.storageError);
assert.equal(throwLoaded.corrupt, false);
assert.equal(
  updateAndSaveProgress(
    throwing,
    PYTHON_PROGRESS_STORAGE_KEY,
    throwLoaded.progress,
    false,
    { kind: 'lesson', id: 'day-1', active: true },
    pyTopicIds,
    pyQuestionIds,
  ).ok,
  false,
);
assert.equal(saveProgress(throwing, PYTHON_PROGRESS_STORAGE_KEY, cleaned.progress).ok, false);
const throwingClear = clearProgress(throwing, PYTHON_PROGRESS_STORAGE_KEY);
assert.equal(throwingClear.ok, false);
assert.match(
  requireItem(throwingClear.error, 'removeItem 失败应返回错误信息'),
  /页面勾选状态保持不变/,
  'removeItem 失败时应明确提示保留当前页面勾选状态',
);

let quotaValue: string | null = null;
const quotaStorage: StorageLike = {
  getItem: () => quotaValue,
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    quotaValue = null;
  },
};
const firstLocalOnly = updateAndSaveProgress(
  quotaStorage,
  PYTHON_PROGRESS_STORAGE_KEY,
  emptyProgress(),
  false,
  { kind: 'lesson', id: 'day-1', active: true },
  pyTopicIds,
  pyQuestionIds,
);
const secondLocalOnly = updateAndSaveProgress(
  quotaStorage,
  PYTHON_PROGRESS_STORAGE_KEY,
  firstLocalOnly.progress,
  false,
  { kind: 'lesson', id: 'day-2', active: true },
  pyTopicIds,
  pyQuestionIds,
);
assert.deepEqual(
  secondLocalOnly.progress.completedLessons,
  ['day-1', 'day-2'],
  '连续写入失败仍须保留当前页面的临时进度',
);

assert.deepEqual(clearProgress(mem, PYTHON_PROGRESS_STORAGE_KEY), { ok: true, error: null });
assert.deepEqual(
  loadProgress(mem, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds).progress,
  { schemaVersion: PROGRESS_SCHEMA_VERSION, completedLessons: [], masteredQuestions: [] },
);
assert.deepEqual(loadProgress(mem, GO_PROGRESS_STORAGE_KEY, goTopicIds, goQuestionIds).progress, {
  schemaVersion: PROGRESS_SCHEMA_VERSION,
  completedLessons: ['go-01'],
  masteredQuestions: ['Q36'],
});

// setIdIncluded (idempotent) and stats helpers
assert.deepEqual(setIdIncluded(['Q1'], 'Q2', true), ['Q1', 'Q2']);
assert.deepEqual(setIdIncluded(['Q1', 'Q2'], 'Q2', true), ['Q1', 'Q2']);
assert.deepEqual(setIdIncluded(['Q1', 'Q2'], 'Q1', false), ['Q2']);
assert.deepEqual(setIdIncluded(['Q2'], 'Q1', false), ['Q2']);
assert.deepEqual(computeStats(['day-1', 'day-2', 'day-3', 'day-4'], new Set(['day-1', 'day-3'])), {
  done: 2,
  total: 4,
  percent: 50,
});
assert.deepEqual(computeStats([], new Set()), { done: 0, total: 0, percent: 0 });

// 6. Local static server security, MIME, caching, and gzip checks
assert.equal(MIME_TYPES['.woff2'], 'font/woff2');
assert.equal(MIME_TYPES['.woff'], 'font/woff');
assert.equal(MIME_TYPES['.txt'], 'text/plain; charset=utf-8');
assert.equal(MIME_TYPES['.map'], 'application/json; charset=utf-8');
assert.equal(MIME_TYPES['.wasm'], 'application/wasm');

function httpRequest(
  port: number,
  options: { method?: string; path: string; headers?: Record<string, string | undefined> },
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method: options.method ?? 'GET',
        path: options.path,
        headers: options.headers,
        setHost: options.headers?.Host === undefined && options.headers?.host === undefined,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks),
          });
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}

async function testServe() {
  const tmpRoot = mkdtempSync(path.join(os.tmpdir(), 'ol-learning-serve-'));
  const dist = path.join(tmpRoot, 'dist');
  const outsideFile = path.join(tmpRoot, 'secret.txt');
  mkdirSync(path.join(dist, '_astro'), { recursive: true });
  mkdirSync(path.join(dist, 'dir-with-dir-index', 'index.html'), { recursive: true });
  const largeHtml = `<!doctype html><html><body>${'x'.repeat(2048)}</body></html>`;
  writeFileSync(path.join(dist, 'index.html'), largeHtml);
  writeFileSync(path.join(dist, '_astro', 'bundle.abc123.js'), 'console.log(1);');
  writeFileSync(path.join(dist, 'font.woff2'), Buffer.from('wOF2'));
  writeFileSync(path.join(dist, 'small.txt'), 'tiny');
  writeFileSync(outsideFile, 'SECRET');
  symlinkSync(outsideFile, path.join(dist, 'escape.txt'));

  const server = createLearningServer({ distDir: dist, port: 0 });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const boundPort = addr.port;

  try {
    const ok = await httpRequest(boundPort, {
      path: '/',
      headers: { Host: `127.0.0.1:${boundPort}`, 'Accept-Encoding': 'gzip' },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.headers['x-content-type-options'], 'nosniff');
    assert.equal(ok.headers['x-frame-options'], 'DENY');
    assert.equal(ok.headers['referrer-policy'], 'no-referrer');
    assert.equal(ok.headers['cross-origin-resource-policy'], 'same-origin');
    const cspHeader = ok.headers['content-security-policy'];
    assert.ok(typeof cspHeader === 'string', '响应应包含字符串 CSP 头');
    assert.match(cspHeader, /frame-src https:\/\/player\.bilibili\.com 'self'/);
    assert.equal(ok.headers['cache-control'], 'no-store');
    assert.equal(ok.headers['content-encoding'], 'gzip');
    assert.equal(ok.headers.vary, 'Accept-Encoding');
    assert.equal(gunzipSync(ok.body).toString('utf8'), largeHtml);

    const localhostOk = await httpRequest(boundPort, {
      path: '/small.txt',
      headers: { Host: `localhost:${boundPort}`, 'Accept-Encoding': 'gzip' },
    });
    assert.equal(localhostOk.status, 200);
    assert.equal(localhostOk.headers['content-type'], 'text/plain; charset=utf-8');
    assert.equal(localhostOk.headers['content-encoding'], undefined);
    assert.equal(localhostOk.body.toString('utf8'), 'tiny');

    const ipv6HostOk = await httpRequest(boundPort, {
      path: '/font.woff2',
      headers: { Host: `[::1]:${boundPort}` },
    });
    assert.equal(ipv6HostOk.status, 200);
    assert.equal(ipv6HostOk.headers['content-type'], 'font/woff2');

    const astroAsset = await httpRequest(boundPort, {
      path: '/_astro/bundle.abc123.js',
      headers: { Host: `127.0.0.1:${boundPort}` },
    });
    assert.equal(astroAsset.status, 200);
    assert.equal(astroAsset.headers['cache-control'], 'public, max-age=31536000, immutable');

    for (const badHost of ['evil.example:4326', `127.0.0.1:${boundPort + 1}`]) {
      const forbidden = await httpRequest(boundPort, {
        path: '/',
        headers: { Host: badHost },
      });
      assert.equal(forbidden.status, 403, `非法 Host 应返回 403: ${badHost}`);
    }

    const post = await httpRequest(boundPort, {
      method: 'POST',
      path: '/',
      headers: { Host: `127.0.0.1:${boundPort}` },
    });
    assert.equal(post.status, 405);
    assert.equal(post.headers.allow, 'GET, HEAD');

    for (const badPath of ['/%E0%A4%A', '/foo%00bar', '//evil.com/x']) {
      const badReq = await httpRequest(boundPort, {
        path: badPath,
        headers: { Host: `127.0.0.1:${boundPort}` },
      });
      assert.equal(badReq.status, 400, `畸形路径应返回 400: ${badPath}`);
    }

    for (const escapePath of ['/../secret.txt', '/%2e%2e/secret.txt', '/escape.txt', '/dir-with-dir-index/']) {
      const blocked = await httpRequest(boundPort, {
        path: escapePath,
        headers: { Host: `127.0.0.1:${boundPort}` },
      });
      assert.equal(blocked.status, 404, `越权/非法目标应返回 404: ${escapePath}`);
      assert.doesNotMatch(blocked.body.toString('utf8'), /SECRET/);
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    rmSync(tmpRoot, { recursive: true, force: true });
  }
}

await testServe();

// 7. Shiki color-class transformer & missing distDir caching checks
{
  const preProps: Record<string, unknown> = {
    class: 'astro-code github-dark-default',
    style: `background-color:${SHIKI_DEFAULT_BG};color:${SHIKI_DEFAULT_FG.toUpperCase()}; overflow-x: auto;`,
  };
  transformPreProperties(preProps);
  assert.equal(preProps.style, undefined, '默认 <pre> 样式应被完全移除');

  const preWithCustom: Record<string, unknown> = {
    style: `background-color:${SHIKI_DEFAULT_BG};color:${SHIKI_DEFAULT_FG};overflow-x:auto;padding-top:4px`,
  };
  transformPreProperties(preWithCustom);
  assert.equal(preWithCustom.style, 'padding-top:4px', '<pre> 非默认样式应被保留');

  const knownUpper: Record<string, unknown> = { style: 'color:#FF7B72' };
  transformSpanProperties(knownUpper);
  assert.equal(knownUpper.class, SHIKI_COLOR_CLASS_MAP['#ff7b72']);
  assert.equal(knownUpper.style, undefined, '已知颜色应转为 class 并移除 inline style');

  const knownWithItalic: Record<string, unknown> = {
    class: 'tok',
    style: 'color:#ffa198; font-style:italic',
  };
  transformSpanProperties(knownWithItalic);
  assert.equal(knownWithItalic.class, `tok ${SHIKI_COLOR_CLASS_MAP['#ffa198']}`);
  assert.equal(knownWithItalic.style, 'font-style:italic', '非颜色样式（如 italic）应保留');

  const defaultFgOnly: Record<string, unknown> = { style: `color:${SHIKI_DEFAULT_FG.toUpperCase()}` };
  transformSpanProperties(defaultFgOnly);
  assert.equal(defaultFgOnly.class, undefined, '默认前景色无需额外 class');
  assert.equal(defaultFgOnly.style, undefined, '默认前景色应移除 inline style');

  const defaultFgItalic: Record<string, unknown> = {
    style: `color:${SHIKI_DEFAULT_FG};font-style:italic`,
  };
  transformSpanProperties(defaultFgItalic);
  assert.equal(defaultFgItalic.style, 'font-style:italic');
  assert.equal(defaultFgItalic.class, undefined);

  const unknownColor: Record<string, unknown> = { style: 'color:#123456;font-weight:bold' };
  transformSpanProperties(unknownColor);
  assert.equal(unknownColor.class, undefined, '未知颜色不应映射为错误 class');
  assert.equal(unknownColor.style, 'color:#123456;font-weight:bold', '未知颜色应优雅保留 inline style');

  const transformer = createShikiClassTransformer();
  const bareSpan: HastElement = {
    type: 'element',
    tagName: 'span',
    properties: { style: `color:${SHIKI_DEFAULT_FG}` },
    children: [{ type: 'text', value: 'hello' }],
  };
  const coloredSpan: HastElement = {
    type: 'element',
    tagName: 'span',
    properties: { style: 'color:#79C0FF' },
    children: [{ type: 'text', value: 'print' }],
  };
  const diffSpan: HastElement = {
    type: 'element',
    tagName: 'span',
    properties: { style: 'user-select: none;' },
    children: [{ type: 'text', value: '+' }],
  };
  transformer.span(bareSpan);
  transformer.span(coloredSpan);
  transformer.span(diffSpan);
  const lineNode: HastElement = {
    type: 'element',
    tagName: 'span',
    properties: { class: 'line' },
    children: [coloredSpan, bareSpan, diffSpan],
  };
  unwrapBareTextSpans(lineNode);
  assert.equal(lineNode.children.length, 3);
  assert.deepEqual(lineNode.children[1], { type: 'text', value: 'hello' }, '裸默认前景色 span 应展开为纯文本');
  assert.equal((lineNode.children[0] as HastElement).properties.class, SHIKI_COLOR_CLASS_MAP['#79c0ff']);
  assert.equal((lineNode.children[2] as HastElement).properties.style, 'user-select:none');

  // resolveFile with explicit null cachedRealRoot and lazy creation in createLearningServer
  const tmpMissing = mkdtempSync(path.join(os.tmpdir(), 'ol-learning-missing-'));
  const missingDist = path.join(tmpMissing, 'dist-later');
  assert.deepEqual(resolveFile('/', missingDist, null), { kind: 'not_found' });
  const lazyServer = createLearningServer({ distDir: missingDist, port: 0 });
  await new Promise<void>((resolve) => lazyServer.listen(0, '127.0.0.1', resolve));
  const lazyAddr = lazyServer.address();
  assert.ok(lazyAddr && typeof lazyAddr === 'object');
  try {
    const before = await httpRequest(lazyAddr.port, {
      path: '/',
      headers: { Host: `127.0.0.1:${lazyAddr.port}` },
    });
    assert.equal(before.status, 404, 'distDir 尚不存在时应返回 404');

    mkdirSync(missingDist, { recursive: true });
    writeFileSync(path.join(missingDist, 'index.html'), '<h1>ready</h1>');
    const after = await httpRequest(lazyAddr.port, {
      path: '/',
      headers: { Host: `127.0.0.1:${lazyAddr.port}` },
    });
    assert.equal(after.status, 200, 'distDir 创建后应能正常提供服务');
    assert.equal(after.body.toString('utf8'), '<h1>ready</h1>');
  } finally {
    await new Promise<void>((resolve) => lazyServer.close(() => resolve()));
    rmSync(tmpMissing, { recursive: true, force: true });
  }
}

console.log('learning unit tests PASS');
