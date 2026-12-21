import type { ServiceItem } from '@tsugi/schema';
import { addMonths } from './dates.ts';

/** A moment in the vehicle's life: a service, or the baseline where tracking started. */
export interface ServicePoint {
  date: string;
  odometerKm: number;
}

export type SchedulableItem = Pick<ServiceItem, 'intervalKm' | 'intervalMonths'>;

export interface NextDue {
  dueAtKm?: number;
  dueAtDate?: string;
}

/** Works out the odometer reading and/or date at which the item is next due. */
export function computeNextDue(item: SchedulableItem, from: ServicePoint): NextDue {
  if (item.intervalKm === undefined && item.intervalMonths === undefined) {
    throw new RangeError('A service item needs a distance interval, a time interval, or both');
  }
  const due: NextDue = {};
  if (item.intervalKm !== undefined) {
    due.dueAtKm = from.odometerKm + item.intervalKm;
  }
  if (item.intervalMonths !== undefined) {
    due.dueAtDate = addMonths(from.date, item.intervalMonths);
  }
  return due;
}
