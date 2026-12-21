import { describe, expect, it } from 'vitest';
import {
  KM_PER_MILE,
  addMonths,
  daysBetween,
  daysInMonth,
  formatDisplayDate,
  kmToMiles,
  milesToKm,
} from '../src/index.ts';

describe('addMonths', () => {
  it.each([
    ['2026-12-15', 1, '2027-01-15', 'rolls over the year'],
    ['2026-05-31', 6, '2026-11-30', 'clamps to a 30-day month'],
    ['2027-01-31', 1, '2027-02-28', 'clamps to February in a common year'],
    ['2028-01-31', 1, '2028-02-29', 'clamps to February in a leap year'],
    ['2028-02-29', 12, '2029-02-28', 'moves 29 Feb to 28 Feb in a common year'],
    ['2028-02-29', 48, '2032-02-29', 'keeps 29 Feb four years later'],
    ['2026-03-31', -1, '2026-02-28', 'goes backwards'],
    ['2026-01-10', -1, '2025-12-10', 'goes backwards across a year'],
    ['2026-04-10', 0, '2026-04-10', 'adds nothing'],
    ['2026-01-15', 120, '2036-01-15', 'adds ten years'],
  ])('%s + %i months = %s (%s)', (start, months, expected) => {
    expect(addMonths(start, months)).toBe(expected);
  });

  it.each(['2026-2-01', 'yesterday', '2026-02-29', '2026-13-01', '2026-00-10', '2026-04-31'])(
    'rejects "%s"',
    (bad) => {
      expect(() => addMonths(bad, 1)).toThrow(RangeError);
    },
  );
});

describe('daysBetween', () => {
  it('counts across a leap day', () => {
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
    expect(daysBetween('2027-02-28', '2027-03-01')).toBe(1);
  });

  it('is negative when the end is earlier and zero for the same day', () => {
    expect(daysBetween('2026-12-21', '2026-12-01')).toBe(-20);
    expect(daysBetween('2026-12-21', '2026-12-21')).toBe(0);
  });

  it('counts a whole leap year', () => {
    expect(daysBetween('2028-01-01', '2029-01-01')).toBe(366);
  });
});

describe('daysInMonth', () => {
  it('follows the Gregorian leap-year rules', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2027, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2100, 2)).toBe(28);
    expect(daysInMonth(2026, 12)).toBe(31);
  });
});

describe('formatDisplayDate', () => {
  it('writes day, short month and year', () => {
    expect(formatDisplayDate('2027-03-12')).toBe('12 Mar 2027');
    expect(formatDisplayDate('2026-12-01')).toBe('1 Dec 2026');
  });
});

describe('distance units', () => {
  it('uses exactly 1.609344 km per mile', () => {
    expect(KM_PER_MILE).toBe(1.609344);
    expect(milesToKm(1)).toBe(1.609344);
    expect(kmToMiles(1.609344)).toBe(1);
  });

  it('round-trips without drift', () => {
    expect(kmToMiles(milesToKm(6213.7))).toBeCloseTo(6213.7, 10);
  });
});
