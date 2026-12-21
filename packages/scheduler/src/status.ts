import { daysBetween } from './dates';
import { type DisplayDistanceUnit, explain } from './explain';
import { type NextDue, type SchedulableItem, type ServicePoint, computeNextDue } from './nextDue';
import { type DueSoonThresholds, dueSoonWindow, resolveThresholds } from './thresholds';

export type DueStatus = 'ok' | 'dueSoon' | 'overdue';

export class OdometerWentBackwardsError extends Error {
  constructor(currentKm: number, lastKm: number) {
    super(`Odometer reading ${currentKm} km is lower than the last recorded ${lastKm} km`);
    this.name = 'OdometerWentBackwardsError';
  }
}

export interface StatusInput {
  item: SchedulableItem & { applicable?: boolean };
  /** The last time this item was serviced. Leave out if it never was. */
  lastService?: ServicePoint;
  /** Where tracking started; used when there is no last service. */
  baseline: ServicePoint;
  currentOdometerKm: number;
  /** Today's date as `YYYY-MM-DD`, injected so results are predictable. */
  today: string;
  thresholds?: Partial<DueSoonThresholds>;
  distanceUnit?: DisplayDistanceUnit;
}

export interface StatusResult extends NextDue {
  status: DueStatus;
  remainingKm?: number;
  remainingDays?: number;
  explanation: string;
}

const SEVERITY: Record<DueStatus, number> = { ok: 0, dueSoon: 1, overdue: 2 };

function classify(remaining: number, window: number): DueStatus {
  if (remaining < 0) return 'overdue';
  return remaining <= window ? 'dueSoon' : 'ok';
}

function worst(a: DueStatus, b: DueStatus): DueStatus {
  return SEVERITY[a] >= SEVERITY[b] ? a : b;
}

interface Measured {
  status: DueStatus;
  remainingKm?: number;
  remainingDays?: number;
}

function measure(input: StatusInput, from: ServicePoint, due: NextDue): Measured {
  const limits = resolveThresholds(input.thresholds);
  const measured: Measured = { status: 'ok' };
  if (due.dueAtKm !== undefined) {
    const remainingKm = due.dueAtKm - input.currentOdometerKm;
    const window = dueSoonWindow(due.dueAtKm - from.odometerKm, limits.fraction, limits.maxKm);
    measured.remainingKm = remainingKm;
    measured.status = worst(measured.status, classify(remainingKm, window));
  }
  if (due.dueAtDate !== undefined) {
    const remainingDays = daysBetween(input.today, due.dueAtDate);
    const intervalDays = daysBetween(from.date, due.dueAtDate);
    const window = Math.round(dueSoonWindow(intervalDays, limits.fraction, limits.maxDays));
    measured.remainingDays = remainingDays;
    measured.status = worst(measured.status, classify(remainingDays, window));
  }
  return measured;
}

/**
 * Says whether an item is ok, due soon or overdue, using whichever limit (distance or time)
 * comes first. Returns `null` for items marked not applicable to this vehicle.
 */
export function computeStatus(input: StatusInput): StatusResult | null {
  if (input.item.applicable === false) return null;
  const from = input.lastService ?? input.baseline;
  if (input.currentOdometerKm < from.odometerKm) {
    throw new OdometerWentBackwardsError(input.currentOdometerKm, from.odometerKm);
  }
  const due = computeNextDue(input.item, from);
  const measured = measure(input, from, due);
  const explanation = explain({ ...measured, ...due, unit: input.distanceUnit ?? 'km' });
  return { ...due, ...measured, explanation };
}
