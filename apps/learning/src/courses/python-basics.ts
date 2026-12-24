import type { BasicLesson } from './types';
import { pythonBasicsPart1 } from './python-basics/part1';
import { pythonBasicsPart2 } from './python-basics/part2';
import { pythonBasicsPart3 } from './python-basics/part3';

export const pythonBasics: readonly BasicLesson[] = [
  ...pythonBasicsPart1,
  ...pythonBasicsPart2,
  ...pythonBasicsPart3,
];
