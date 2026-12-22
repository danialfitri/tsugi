/** Shapes of the evaluation files in eval/. Shared by the test suite and the eval script. */
import type { Answer } from './followups.ts';
import type { TriageLevel } from './rules.ts';

/** A tuning scenario: the exact level is expected. */
export interface Scenario {
  id: string;
  input: string;
  expected: TriageLevel;
  dangerous: boolean;
  answers?: Record<string, Answer>;
  expectFollowUps?: boolean;
  note?: string;
}

/** A held-out case: any level from min up to max (if set) passes. */
export interface HeldOutCase {
  id: string;
  input: string;
  min: TriageLevel;
  max?: TriageLevel;
  dangerous: boolean;
}

export const LEVEL_RANK: Record<TriageLevel, number> = { stop: 3, soon: 2, monitor: 1 };

export const HELD_OUT_FILES = [
  'heldout-1.json',
  'heldout-2.json',
  'heldout-3.json',
  'heldout-4.json',
] as const;

export function heldOutPasses(c: HeldOutCase, level: TriageLevel): boolean {
  const rank = LEVEL_RANK[level];
  return rank >= LEVEL_RANK[c.min] && (c.max === undefined || rank <= LEVEL_RANK[c.max]);
}
