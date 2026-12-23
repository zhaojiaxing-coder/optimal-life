import { goCourse } from './go';
import { pythonCourse } from './python';
import { typescriptCourse } from './typescript';
import type { LearningCourse } from './types';

// 注册表驱动总览页、顶栏导航与 [course].astro 静态路由，新增语言课程时只需在此追加。
export const COURSES: readonly LearningCourse[] = [
  pythonCourse,
  goCourse,
  typescriptCourse,
];

export function getCourseBySlug(slug: string): LearningCourse | undefined {
  return COURSES.find((course) => course.slug === slug);
}

export function getCourseStatsSummary(course: LearningCourse): {
  moduleCount: number;
  topicCount: number;
  questionCount: number;
} {
  return {
    moduleCount: course.modules.length,
    topicCount: course.modules.reduce((sum, mod) => sum + mod.topics.length, 0),
    questionCount: course.questions.length,
  };
}
