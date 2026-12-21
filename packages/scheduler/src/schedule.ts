import type { ServiceItem, ServiceRecord } from '@tsugi/schema';
import type { ServicePoint } from './nextDue.ts';
import { type StatusInput, type StatusResult, computeStatus } from './status.ts';

export interface ScheduleInput extends Omit<StatusInput, 'item' | 'lastService'> {
  items: Pick<ServiceItem, 'id' | 'intervalKm' | 'intervalMonths' | 'applicable'>[];
  records: Pick<ServiceRecord, 'itemId' | 'date' | 'odometerKm'>[];
}

export interface ScheduleEntry extends StatusResult {
  itemId: string;
}

const ORDER = { overdue: 0, dueSoon: 1, ok: 2 } as const;

/** The most recent service of one item: latest date, then highest odometer. */
export function latestService(
  itemId: string,
  records: ScheduleInput['records'],
): ServicePoint | undefined {
  let latest: ServicePoint | undefined;
  for (const record of records) {
    if (record.itemId !== itemId) continue;
    const newer =
      !latest ||
      record.date > latest.date ||
      (record.date === latest.date && record.odometerKm > latest.odometerKm);
    if (newer) latest = { date: record.date, odometerKm: record.odometerKm };
  }
  return latest;
}

function byUrgency(a: ScheduleEntry, b: ScheduleEntry): number {
  const order = ORDER[a.status] - ORDER[b.status];
  if (order !== 0) return order;
  // Distance-only items have no date, so they go after dated items of the same status.
  const noDate = Number.MAX_SAFE_INTEGER;
  return (a.remainingDays ?? noDate) - (b.remainingDays ?? noDate);
}

/** Status of every applicable item for one vehicle, most urgent first. */
export function computeSchedule({ items, records, ...rest }: ScheduleInput): ScheduleEntry[] {
  const entries: ScheduleEntry[] = [];
  for (const item of items) {
    const lastService = latestService(item.id, records);
    const result = computeStatus({ ...rest, item, ...(lastService && { lastService }) });
    if (result) entries.push({ itemId: item.id, ...result });
  }
  return entries.sort(byUrgency);
}
