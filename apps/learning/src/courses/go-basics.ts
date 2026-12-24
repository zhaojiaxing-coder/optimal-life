import type { BasicLesson } from './types';
import { goBasicsPart1 } from './go-basics/part1';
import { goBasicsPart2 } from './go-basics/part2';
import { goBasicsPart3 } from './go-basics/part3';

export const goBasics: readonly BasicLesson[] = [
  ...goBasicsPart1,
  ...goBasicsPart2,
  ...goBasicsPart3,
];
