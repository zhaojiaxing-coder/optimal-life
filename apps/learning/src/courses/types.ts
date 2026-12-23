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

export interface CodeExample {
  language: string;
  caption?: string;
  code: string;
}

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

export interface CourseTopic {
  id: string;
  code: string;
  title: string;
  summary: string;
  proficiency: ProficiencyLabel;
  contexts: readonly ContextLabel[];
  tasks: readonly string[];
  javaContrast?: string;
  pitfall?: string;
  codeExample?: CodeExample;
  videoLinks?: readonly TopicVideoLink[];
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

export interface SidebarVideoLink {
  label: string;
  url: string;
}

export interface LearningCourse {
  slug: string;
  languageLabel: string;
  storageKey: string;
  pageTitle: string;
  pageDescription: string;
  overview: CourseOverview;
  mainVideoLabel?: string;
  mainVideoAriaPrefix?: string;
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
