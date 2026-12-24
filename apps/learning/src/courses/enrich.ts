import type { CourseModule, CourseTopic, LearningCourse, ModuleProjectLab, SetupGuide } from './types';

export type TopicEnrichment = Partial<
  Pick<
    CourseTopic,
    | 'goal'
    | 'deepExplanation'
    | 'syntaxNotes'
    | 'variants'
    | 'commonErrors'
    | 'checks'
    | 'practices'
    | 'verifyCommand'
    | 'trace'
  >
> & {
  previewHtml?: string;
  runnableJs?: string;
  runnableNote?: string;
};

export interface CourseEnrichment {
  setup?: SetupGuide;
  moduleLabs?: Readonly<Record<string, ModuleProjectLab>>;
  topics?: Readonly<Record<string, TopicEnrichment>>;
}

export function findOrphanEnrichmentKeys(
  course: LearningCourse,
  enrichment: CourseEnrichment,
): { moduleLabs: string[]; topics: string[] } {
  const moduleIds = new Set(course.modules.map((mod) => mod.id));
  const topicIds = new Set(course.modules.flatMap((mod) => mod.topics.map((topic) => topic.id)));
  const moduleLabs = Object.keys(enrichment.moduleLabs ?? {}).filter((id) => !moduleIds.has(id));
  const topics = Object.keys(enrichment.topics ?? {}).filter((id) => !topicIds.has(id));
  return { moduleLabs, topics };
}

export function applyCourseEnrichment(
  course: LearningCourse,
  enrichment: CourseEnrichment,
): LearningCourse {
  const orphans = findOrphanEnrichmentKeys(course, enrichment);
  if (orphans.moduleLabs.length > 0 || orphans.topics.length > 0) {
    throw new Error(
      `Course enrichment for "${course.slug}" has unmatched keys: moduleLabs=[${orphans.moduleLabs.join(', ')}], topics=[${orphans.topics.join(', ')}]`,
    );
  }
  const modules: CourseModule[] = course.modules.map((mod) => {
    const projectLab = enrichment.moduleLabs?.[mod.id] ?? mod.projectLab;
    const topics: CourseTopic[] = mod.topics.map((topic) => {
      const extra = enrichment.topics?.[topic.id];
      if (!extra) return topic;
      const { previewHtml, runnableJs, runnableNote, ...topicExtra } = extra;
      const codeExample =
        previewHtml !== undefined || runnableJs !== undefined || runnableNote !== undefined
          ? {
              ...topic.codeExample,
              ...(previewHtml !== undefined ? { previewHtml } : {}),
              ...(runnableJs !== undefined ? { runnableJs } : {}),
              ...(runnableNote !== undefined ? { runnableNote } : {}),
            }
          : topic.codeExample;
      return {
        ...topic,
        ...topicExtra,
        codeExample,
      };
    });
    return {
      ...mod,
      ...(projectLab ? { projectLab } : {}),
      topics,
    };
  });
  return {
    ...course,
    ...(enrichment.setup ? { setup: enrichment.setup } : {}),
    modules,
  };
}
