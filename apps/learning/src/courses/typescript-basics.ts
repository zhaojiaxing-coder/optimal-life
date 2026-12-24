import type { BasicLesson } from './types';
import { typescriptBasicsPart1 } from './typescript-basics/part1';
import { typescriptBasicsPart2 } from './typescript-basics/part2';
import { typescriptBasicsPart3 } from './typescript-basics/part3';

export const typescriptBasics: readonly BasicLesson[] = [
  ...typescriptBasicsPart1,
  ...typescriptBasicsPart2,
  ...typescriptBasicsPart3,
];
