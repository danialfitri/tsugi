import {
  type CheckResult,
  WEEKLY_CHECK_ITEMS,
  type WeeklyCheck,
  type WeeklyCheckItem,
  flaggedItems,
} from '@tsugi/schema';
import { newId } from '../../lib/format.ts';

export type CheckResults = Partial<Record<WeeklyCheckItem, CheckResult>>;

export function checkInput(vehicleId: string, date: string, results: CheckResults, notes: string) {
  return { id: newId(), vehicleId, date, results, notes };
}

export function allAnswered(results: CheckResults): boolean {
  return WEEKLY_CHECK_ITEMS.every((item) => results[item] !== undefined);
}

/** An issue describing what the check flagged, ready for the user to add detail. */
export function issueFromCheck(
  check: WeeklyCheck,
  label: (item: WeeklyCheckItem) => string,
  title: string,
  now: Date,
) {
  const flagged = flaggedItems(check).map(label);
  const symptoms = [flagged.join(', '), check.notes].filter(Boolean).join('\n\n');
  return {
    id: newId(),
    vehicleId: check.vehicleId,
    title,
    symptoms,
    startedOn: check.date,
    createdAt: now.toISOString(),
  };
}
