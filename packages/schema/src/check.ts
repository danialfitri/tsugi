import { z } from 'zod';
import { Id, IsoDate, Notes } from './common.ts';

/** The quick checks an owner can do in a few minutes, once a week. */
export const WEEKLY_CHECK_ITEMS = [
  'engine-oil-level',
  'coolant-level',
  'tyre-pressures',
  'tyre-condition',
  'lights',
  'wipers-washer',
  'warning-lights',
] as const;

export const WeeklyCheckItem = z.enum(WEEKLY_CHECK_ITEMS);
export const CheckResult = z.enum(['ok', 'attention', 'skipped']);

export const WeeklyCheck = z.object({
  id: Id,
  vehicleId: Id,
  date: IsoDate,
  results: z.partialRecord(WeeklyCheckItem, CheckResult),
  notes: Notes,
  /** The issue opened from this check, if any. */
  issueId: Id.optional(),
});

export type WeeklyCheckItem = z.infer<typeof WeeklyCheckItem>;
export type CheckResult = z.infer<typeof CheckResult>;
export type WeeklyCheck = z.infer<typeof WeeklyCheck>;

/** The checks marked as needing attention, in the standard order. */
export function flaggedItems(check: Pick<WeeklyCheck, 'results'>): WeeklyCheckItem[] {
  return WEEKLY_CHECK_ITEMS.filter((item) => check.results[item] === 'attention');
}
