import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THRESHOLDS,
  computeNextDue,
  dueSoonWindow,
  resolveThresholds,
} from '../src/index.ts';

const from = { date: '2026-06-01', odometerKm: 48_500 };

describe('computeNextDue', () => {
  it('gives both limits when the item has both intervals', () => {
    expect(computeNextDue({ intervalKm: 10_000, intervalMonths: 6 }, from)).toEqual({
      dueAtKm: 58_500,
      dueAtDate: '2026-12-01',
    });
  });

  it('gives only a distance for distance-only items', () => {
    expect(computeNextDue({ intervalKm: 40_000 }, from)).toEqual({ dueAtKm: 88_500 });
  });

  it('gives only a date for time-only items', () => {
    expect(computeNextDue({ intervalMonths: 24 }, from)).toEqual({ dueAtDate: '2028-06-01' });
  });

  it('uses calendar-correct month ends', () => {
    const due = computeNextDue({ intervalMonths: 1 }, { date: '2027-01-31', odometerKm: 0 });
    expect(due.dueAtDate).toBe('2027-02-28');
  });

  it('refuses an item with no interval', () => {
    expect(() => computeNextDue({}, from)).toThrow(/distance interval, a time interval/);
  });
});

describe('due-soon thresholds', () => {
  it('defaults to 10% capped at 1,000 km or 30 days', () => {
    expect(DEFAULT_THRESHOLDS).toEqual({ fraction: 0.1, maxKm: 1000, maxDays: 30 });
  });

  it('uses the smaller of the fraction and the cap', () => {
    expect(dueSoonWindow(10_000, 0.1, 1000)).toBe(1000);
    expect(dueSoonWindow(5000, 0.1, 1000)).toBe(500);
    expect(dueSoonWindow(183, 0.1, 30)).toBeCloseTo(18.3);
    expect(dueSoonWindow(730, 0.1, 30)).toBe(30);
  });

  it('is never zero', () => {
    expect(dueSoonWindow(5, 0.1, 1000)).toBe(1);
    expect(dueSoonWindow(10_000, 0, 1000)).toBe(1);
    expect(dueSoonWindow(10_000, 0.1, 0)).toBe(1);
  });

  it('merges overrides with the defaults', () => {
    expect(resolveThresholds({ maxKm: 500 })).toEqual({ fraction: 0.1, maxKm: 500, maxDays: 30 });
    expect(resolveThresholds()).toEqual(DEFAULT_THRESHOLDS);
  });
});
