/**
 * When a service starts counting as "due soon": within `fraction` of its interval, capped at
 * `maxKm` / `maxDays`, whichever is smaller. The window is never zero.
 */
export interface DueSoonThresholds {
  fraction: number;
  maxKm: number;
  maxDays: number;
}

export const DEFAULT_THRESHOLDS: DueSoonThresholds = {
  fraction: 0.1,
  maxKm: 1000,
  maxDays: 30,
};

/** Smallest possible window: 1 km or 1 day. */
const MIN_WINDOW = 1;

export function resolveThresholds(overrides: Partial<DueSoonThresholds> = {}): DueSoonThresholds {
  return { ...DEFAULT_THRESHOLDS, ...overrides };
}

/** Size of the due-soon window for an interval, in the interval's own unit (km or days). */
export function dueSoonWindow(interval: number, fraction: number, max: number): number {
  return Math.max(Math.min(interval * fraction, max), MIN_WINDOW);
}
