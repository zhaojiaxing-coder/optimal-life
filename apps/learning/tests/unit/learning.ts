import assert from 'node:assert/strict';
import { COURSES, getCourseBySlug, getCourseStatsSummary } from '../../src/courses';
import { goCourse, GO_PROGRESS_STORAGE_KEY } from '../../src/courses/go';
import { parseInlineCode, parseQuestionPrompt } from '../../src/courses/parser';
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
import {
  clearProgress,
  computeStats,
  emptyProgress,
  loadProgress,
  saveProgress,
  setIdIncluded,
  toggleId,
  updateAndSaveProgress,
  type StorageLike,
} from '../../src/lib/progress';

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
  for (const mod of course.modules) {
    chunks.push(mod.title, mod.focus, mod.checkpoint.title, ...mod.checkpoint.criteria);
    for (const topic of mod.topics) {
      chunks.push(topic.code, topic.title, topic.summary, ...topic.tasks);
      if (topic.javaContrast) chunks.push(topic.javaContrast);
      if (topic.pitfall) chunks.push(topic.pitfall);
      for (const link of topic.videoLinks ?? []) chunks.push(link.label);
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
  PROFICIENCY_LEGEND.find((i) => i.label === '必会')?.description.includes('能讲、读、写'),
  '必会定义应为能讲、读、写',
);
assert.ok(
  PROFICIENCY_LEGEND.find((i) => i.label === '熟悉')?.description.includes('能读、查文档改'),
  '熟悉定义应为能读、查文档改',
);
assert.ok(
  PROFICIENCY_LEGEND.find((i) => i.label === '了解')?.description.includes('认得概念知道用途'),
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
  let topicVideoLinkCount = 0;
  let codeExampleCount = 0;
  for (const topic of allTopics) {
    if (topic.codeExample) {
      codeExampleCount += 1;
      assert.ok(topic.codeExample.language.trim().length > 0, `${topic.id} 代码块缺少 language`);
      assert.ok(topic.codeExample.caption?.trim().length, `${topic.id} 代码块缺少 caption`);
      assert.ok(topic.codeExample.code.trim().length > 0, `${topic.id} 代码块不能为空`);
    }
    for (const vl of topic.videoLinks ?? []) {
      assert.match(vl.url, BILIBILI_PART_URL_RE, `${topic.id} videoLinks URL 格式不合法: ${vl.url}`);
      topicVideoLinkCount += 1;
    }
  }
  assert.ok(topicVideoLinkCount >= 6, `${course.slug} 应提供多处直达分 P 视频链接`);
  assert.ok(codeExampleCount >= 9, `${course.slug} 应提供足够的可读代码示例`);

  // Schedule-free, legacy taxonomy & authoring-process wording guards
  const text = collectCourseText(course);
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
const pyQ33 = pythonCourse.questions.find((q) => q.id === 'Q33');
assert.ok(pyQ33?.answer.includes('阻塞当前线程和事件循环'), 'Python Q33 应明确阻塞事件循环');
const pyQ35 = pythonCourse.questions.find((q) => q.id === 'Q35');
assert.ok(pyQ35?.answer.includes('默认 CPython 构建'), 'Python Q35 应区分默认 CPython 构建');
assert.ok(pyQ35?.answer.includes('可选 free-threaded 构建'), 'Python Q35 应明确 free-threaded 是可选构建');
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
const py11 = pythonCourse.modules.flatMap((m) => m.topics).find((t) => t.code === 'PY-11');
assert.ok(
  py11?.codeExample?.code.includes('@app.get("/orders/{order_id}"') &&
    py11.codeExample.code.includes('Depends(get_session)') &&
    py11.codeExample.code.includes('HTTPException') &&
    py11.codeExample.code.includes('404'),
  'Python FastAPI 示例应含装饰器、依赖、异常与具体输入输出',
);

// Go: net/http module precedes Gin module, with equivalent route examples
const netHttpModIdx = goCourse.modules.findIndex((m) => m.title.includes('net/http'));
const ginModIdx = goCourse.modules.findIndex((m) => m.title.includes('Gin'));
assert.ok(netHttpModIdx >= 0 && ginModIdx > netHttpModIdx, 'Go 课程应先学标准库 net/http，再学 Gin');
const go12 = goCourse.modules.flatMap((m) => m.topics).find((t) => t.id === 'go-12');
const go15 = goCourse.modules.flatMap((m) => m.topics).find((t) => t.id === 'go-15');
assert.ok(
  go12?.codeExample?.caption?.includes('Go 1.22+') &&
    go12.codeExample.code.includes('PathValue("id")'),
  'Go net/http 示例应标明 Go 1.22+ 并使用 PathValue',
);
assert.ok(
  go15?.codeExample?.code.includes('c.Param("id")') && go15.codeExample.code.includes('/orders/:id'),
  'Go Gin 示例应提供等价 /orders/:id 路由',
);
assert.ok(
  goCourse.questions.some((q) => q.id === 'Q36' && q.prompt.includes('MyErr')),
  'Go 应包含 typed-nil 接口陷阱代码题',
);

// TypeScript: HTML/CSS prerequisite first, coordinated form/CSS/DOM examples, reading-first Vue 3 & React modules
assert.ok(
  typescriptCourse.modules[0]?.title.includes('HTML/CSS'),
  'TypeScript 首个模块应为 HTML/CSS 前置导览',
);
const tsTopics = typescriptCourse.modules.flatMap((m) => m.topics);
const ts02 = tsTopics.find((t) => t.id === 'ts-02');
const ts03 = tsTopics.find((t) => t.id === 'ts-03');
const ts05 = tsTopics.find((t) => t.id === 'ts-05');
const ts14 = tsTopics.find((t) => t.id === 'ts-14');
const ts21 = tsTopics.find((t) => t.id === 'ts-21');
const ts25 = tsTopics.find((t) => t.id === 'ts-25');
assert.ok(
  ts02?.codeExample?.code.includes('id="order-form"') &&
    ts03?.codeExample?.code.includes('.order-form.is-loading') &&
    ts05?.codeExample?.code.includes("querySelector('#order-form')"),
  'TypeScript 课程应提供相互对应的 HTML 表单、CSS 状态选择器与 DOM 事件示例',
);
assert.ok(
  ts14?.codeExample?.code.includes('OrderResult') && ts14.codeExample.code.includes('switch (r.status)'),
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
const linkedTsQuestionIds = new Set(tsTopics.flatMap((t) => t.questions));
assert.deepEqual(
  typescriptCourse.questions.filter((q) => !linkedTsQuestionIds.has(q.id)).map((q) => q.id),
  [],
  'TypeScript 课程每道题都应至少被一个知识点关联',
);
assert.equal(
  /Vue\s*2|选项式\s*API|Options\s*API|React\.Component|类组件|forwardRef|withDefaults|3\.0–3\.4/i.test(
    collectCourseText(typescriptCourse),
  ),
  false,
  'TypeScript 课程应聚焦 2026 主流写法，不应保留 Vue 2、React 类组件、forwardRef 或 Vue 3.0–3.4 旧写法',
);
assert.ok(
  ts21?.codeExample?.code.includes('AbortController') &&
    ts25?.codeExample?.code.includes('AbortController'),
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
const pyQ44 = pythonCourse.questions.find((q) => q.id === 'Q44')!;
const pyQ44Blocks = parseQuestionPrompt(pyQ44.prompt);
assert.equal(pyQ44Blocks.length, 2);
assert.equal(pyQ44Blocks[0]?.kind, 'text');
assert.equal(pyQ44Blocks[1]?.kind, 'code');
assert.equal(pyQ44Blocks[1]?.language, 'python');
assert.ok(pyQ44Blocks[1]?.content.includes('funcs = [lambda: i for i in range(3)]'));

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
  completedLessons: ['day-1', 'day-2'],
  masteredQuestions: ['Q1', 'Q35'],
});
assert.deepEqual(loadProgress(mem, GO_PROGRESS_STORAGE_KEY, goTopicIds, goQuestionIds).progress, {
  completedLessons: ['go-01'],
  masteredQuestions: ['Q36'],
});
assert.deepEqual(
  loadProgress(mem, TYPESCRIPT_PROGRESS_STORAGE_KEY, tsTopicIds, tsQuestionIds).progress,
  { completedLessons: [], masteredQuestions: [] },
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
  completedLessons: ['day-1'],
  masteredQuestions: ['Q2'],
});

// Corrupt JSON returns accessible error, corrupt=true, and empty progress
const corrupt = createMemoryStorage({ [PYTHON_PROGRESS_STORAGE_KEY]: '{not-json' });
const corruptLoaded = loadProgress(corrupt, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds);
assert.equal(corruptLoaded.corrupt, true);
assert.ok(corruptLoaded.storageError && corruptLoaded.storageError.includes('损坏'));
assert.deepEqual(corruptLoaded.progress, { completedLessons: [], masteredQuestions: [] });
const emptyCorruptStore = createMemoryStorage({ [PYTHON_PROGRESS_STORAGE_KEY]: '' });
assert.equal(
  loadProgress(emptyCorruptStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds).corrupt,
  true,
  '已存在的空字符串不是缺失值，应按损坏 JSON 保护',
);

// Non-object JSON values also mark corrupt=true
const arrayStore = createMemoryStorage({ [PYTHON_PROGRESS_STORAGE_KEY]: '["day-1"]' });
assert.equal(loadProgress(arrayStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds).corrupt, true);
const nullJsonStore = createMemoryStorage({ [PYTHON_PROGRESS_STORAGE_KEY]: 'null' });
assert.equal(loadProgress(nullJsonStore, PYTHON_PROGRESS_STORAGE_KEY, pyTopicIds, pyQuestionIds).corrupt, true);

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
assert.equal(clearProgress(throwing, PYTHON_PROGRESS_STORAGE_KEY).ok, false);
assert.match(
  clearProgress(throwing, PYTHON_PROGRESS_STORAGE_KEY).error ?? '',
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
  { completedLessons: [], masteredQuestions: [] },
);
assert.deepEqual(loadProgress(mem, GO_PROGRESS_STORAGE_KEY, goTopicIds, goQuestionIds).progress, {
  completedLessons: ['go-01'],
  masteredQuestions: ['Q36'],
});

// Toggle, setIdIncluded (idempotent) and stats helpers
assert.deepEqual(setIdIncluded(['Q1'], 'Q2', true), ['Q1', 'Q2']);
assert.deepEqual(setIdIncluded(['Q1', 'Q2'], 'Q2', true), ['Q1', 'Q2']);
assert.deepEqual(setIdIncluded(['Q1', 'Q2'], 'Q1', false), ['Q2']);
assert.deepEqual(setIdIncluded(['Q2'], 'Q1', false), ['Q2']);
assert.deepEqual(toggleId(['Q1'], 'Q2'), ['Q1', 'Q2']);
assert.deepEqual(toggleId(['Q1', 'Q2'], 'Q1'), ['Q2']);
assert.deepEqual(computeStats(['day-1', 'day-2', 'day-3', 'day-4'], new Set(['day-1', 'day-3'])), {
  done: 2,
  total: 4,
  percent: 50,
});
assert.deepEqual(computeStats([], new Set()), { done: 0, total: 0, percent: 0 });

console.log('learning unit tests PASS');
