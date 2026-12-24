export type ProficiencyLabel = '必会' | '熟悉' | '了解';

export type ContextLabel = '面试常问' | '项目常见' | '深入追问';

export const PROFICIENCY_LABELS: readonly ProficiencyLabel[] = ['必会', '熟悉', '了解'];
export const CONTEXT_LABELS: readonly ContextLabel[] = ['面试常问', '项目常见', '深入追问'];

export interface LabelLegendItem {
  label: ProficiencyLabel | ContextLabel;
  description: string;
}

export const PROFICIENCY_LEGEND: readonly LabelLegendItem[] = [
  {
    label: '必会',
    description: '能讲、读、写：能讲清原理、读懂企业代码并写出核心片段。',
  },
  {
    label: '熟悉',
    description: '能读、查文档改：读懂项目里的用法与常见陷阱，修改时能查官方文档改对。',
  },
  {
    label: '了解',
    description: '认得概念知道用途：遇到时能认出它解决什么问题，不必预先死记细节。',
  },
];

export const CONTEXT_LEGEND: readonly LabelLegendItem[] = [
  {
    label: '面试常问',
    description: '通用语言基础与核心机制中经常被提问的点（非特定公司真题）。',
  },
  {
    label: '项目常见',
    description: '企业真实代码库里高频出现的写法、结构或工程约定。',
  },
  {
    label: '深入追问',
    description: '回答完主问题后，容易继续深挖的边界条件或运行机制。',
  },
];

export type CodeExample = {
  language: 'python' | 'go' | 'html' | 'css' | 'javascript' | 'typescript' | 'tsx' | 'vue' | 'json' | 'text';
  caption: string;
  code: string;
  previewHtml?: string;
  runnableJs?: string;
  runnableNote?: string;
} & ({ output: string } | { effect: string });

export interface CourseQuestion {
  id: string;
  proficiency: ProficiencyLabel;
  contexts: readonly ContextLabel[];
  category?: string;
  prompt: string;
  answer: string;
  followUp: string;
}

export interface TopicVideoLink {
  label: string;
  url: string;
}

export interface LessonTrace {
  columns: readonly [string, string, string];
  rows: readonly (readonly [string, string, string])[];
}

export interface SyntaxNote {
  label: string;
  detail: string;
}

export interface LessonVariant {
  title: string;
  scenario: string;
  code: string;
  language?: CodeExample['language'];
  input?: string;
  output?: string;
  effect?: string;
  previewHtml?: string;
  runnableJs?: string;
  runnableNote?: string;
  explanation: readonly string[];
  takeaway?: string;
}

export interface LessonPitfall {
  title: string;
  wrongCode: string;
  language?: CodeExample['language'];
  errorOrResult: string;
  why: string;
  fixCode: string;
  fixNote: string;
}

export interface LessonCheck {
  id: string;
  kind: 'choice' | 'predict';
  prompt: string;
  code?: string;
  language?: CodeExample['language'];
  options?: readonly string[];
  answer: string;
  explain: string;
}

export interface PracticeTier {
  level: '读码预测' | '改错调试' | '动手编写';
  prompt: string;
  starterCode?: string;
  language?: CodeExample['language'];
  hint?: string;
  solutionCode?: string;
  answer: string;
  verifyCriteria?: readonly string[];
}

export interface SetupGuide {
  title: string;
  runtimeNote: string;
  commands: readonly { label: string; command: string }[];
  tip: string;
}

export interface ModuleProjectLab {
  title: string;
  scenario: string;
  steps: readonly string[];
  verify: string;
}

export interface BasicLesson {
  id: string;
  title: string;
  question: string;
  goal?: string;
  code: string;
  input?: string;
  output: string;
  runnableJs?: string;
  runnableNote?: string;
  mentalModel?: readonly string[];
  explanation: readonly string[];
  trace?: LessonTrace;
  syntaxNotes?: readonly SyntaxNote[];
  variants?: readonly LessonVariant[];
  commonErrors?: readonly LessonPitfall[];
  checks?: readonly LessonCheck[];
  video: TopicVideoLink;
  watchFor: string;
  exercise: string;
  answer: string;
  practices?: readonly PracticeTier[];
}

export interface CourseTopic {
  id: string;
  code: string;
  title: string;
  problem: string;
  goal?: string;
  trace?: LessonTrace;
  summary: string;
  deepExplanation?: readonly string[];
  syntaxNotes?: readonly SyntaxNote[];
  variants?: readonly LessonVariant[];
  commonErrors?: readonly LessonPitfall[];
  checks?: readonly LessonCheck[];
  exercise: string;
  answer: string;
  practices?: readonly PracticeTier[];
  verifyCommand?: string;
  proficiency: ProficiencyLabel;
  contexts: readonly ContextLabel[];
  tasks: readonly string[];
  pitfall?: string;
  codeExample: CodeExample;
  videoLinks: readonly [TopicVideoLink, ...TopicVideoLink[]];
  questions: readonly string[];
}

export interface ModuleCheckpoint {
  title: string;
  criteria: readonly string[];
}

export interface CourseModule {
  id: string;
  title: string;
  focus: string;
  checkpoint: ModuleCheckpoint;
  projectLab?: ModuleProjectLab;
  topics: readonly CourseTopic[];
}

export interface LearningResource {
  category: 'main-video' | 'backup-video' | 'official' | 'community';
  tag?: string;
  title: string;
  url: string;
  note: string;
}

export interface QuestionSection {
  id: string;
  code: string;
  title: string;
  description: string;
  questionIds: readonly string[];
}

export interface PromptSegment {
  kind: 'text' | 'code';
  content: string;
  language?: string;
}

export interface CourseOverview {
  kickerLabel: string;
  title: string;
  deck: string;
  background: string;
  studyNote: string;
  goal: string;
  answerFramework: readonly string[];
  boundaries: readonly string[];
}

export const DEFAULT_OVERVIEW_META = {
  kickerLabel: '进阶阅读',
  studyNote: '按专题顺序自主推进，按需选看与自测',
  answerFramework: ['先结论', '再机制', '给例子', '讲限制', '回应追问'],
} as const satisfies Pick<CourseOverview, 'kickerLabel' | 'studyNote' | 'answerFramework'>;

export interface SidebarVideoLink {
  label: string;
  url: string;
}

export interface LearningCourse {
  slug: string;
  codeLanguage?: CodeExample['language'];
  languageLabel: string;
  storageKey: string;
  pageTitle: string;
  pageDescription: string;
  overview: CourseOverview;
  setup?: SetupGuide;
  basics: readonly BasicLesson[];
  mainVideoLabel?: string;
  backupVideoLabel?: string;
  resourcesHeading: string;
  resourcesMeta: string;
  resources: readonly LearningResource[];
  roadmapHeading: string;
  roadmapMeta: string;
  modules: readonly CourseModule[];
  questionBankHeading: string;
  questionBankMeta: string;
  questionSections: readonly QuestionSection[];
  questions: readonly CourseQuestion[];
  sidebarVideoLinks: readonly SidebarVideoLink[];
  sidebarVideoNote: string;
}
