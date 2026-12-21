import { daysBetween } from './dates.ts';
import { type DisplayDistanceUnit, explain } from './explain.ts';
import {
  type NextDue,
  type SchedulableItem,
  type ServicePoint,
  computeNextDue,
} from './nextDue.ts';
import { type DueSoonThresholds, dueSoonWindow, resolveThresholds } from './thresholds.ts';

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
  /** Share of the interval used up, by whichever limit is closer: 0 = just done, 1 = due. */
  progress: number;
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
  progress: number;
  remainingKm?: number;
  remainingDays?: number;
}

interface Dimension {
  remaining: number;
  interval: number;
  max: number;
}

function used({ remaining, interval }: Dimension): number {
  return interval > 0 ? 1 - remaining / interval : 1;
}

function apply(measured: Measured, dim: Dimension, fraction: number, round: boolean): void {
  const raw = dueSoonWindow(dim.interval, fraction, dim.max);
  const window = round ? Math.round(raw) : raw;
  measured.status = worst(measured.status, classify(dim.remaining, window));
  measured.progress = Math.max(measured.progress, used(dim));
}

function measure(input: StatusInput, from: ServicePoint, due: NextDue): Measured {
  const limits = resolveThresholds(input.thresholds);
  const measured: Measured = { status: 'ok', progress: 0 };
  if (due.dueAtKm !== undefined) {
    const remaining = due.dueAtKm - input.currentOdometerKm;
    const interval = due.dueAtKm - from.odometerKm;
    measured.remainingKm = remaining;
    apply(measured, { remaining, interval, max: limits.maxKm }, limits.fraction, false);
  }
  if (due.dueAtDate !== undefined) {
    const remaining = daysBetween(input.today, due.dueAtDate);
    const interval = daysBetween(from.date, due.dueAtDate);
    measured.remainingDays = remaining;
    apply(measured, { remaining, interval, max: limits.maxDays }, limits.fraction, true);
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
