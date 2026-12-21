import { describe, expect, it } from 'vitest';
import { computeSchedule, latestService } from '../src/index.ts';

const records = [
  { itemId: 'oil', date: '2026-01-20', odometerKm: 42_100 },
  { itemId: 'oil', date: '2026-06-01', odometerKm: 48_500 },
  { itemId: 'tyres', date: '2026-03-01', odometerKm: 44_000 },
  { itemId: 'tyres', date: '2026-03-01', odometerKm: 44_050 },
];

describe('latestService', () => {
  it('picks the most recent record for the item', () => {
    expect(latestService('oil', records)).toEqual({ date: '2026-06-01', odometerKm: 48_500 });
  });

  it('breaks a same-day tie by the higher odometer', () => {
    expect(latestService('tyres', records)?.odometerKm).toBe(44_050);
  });

  it('returns undefined when the item was never serviced', () => {
    expect(latestService('coolant', records)).toBeUndefined();
  });
});

describe('computeSchedule', () => {
  const schedule = computeSchedule({
    items: [
      { id: 'tyres', intervalKm: 40_000, applicable: true },
      { id: 'air-filter', intervalKm: 30_000, applicable: true },
      { id: 'oil', intervalKm: 10_000, intervalMonths: 6, applicable: true },
      { id: 'coolant', intervalMonths: 24, applicable: true },
      { id: 'brake-fluid', intervalMonths: 11, applicable: true },
      { id: 'chain', intervalKm: 1000, applicable: false },
    ],
    records,
    baseline: { date: '2026-01-15', odometerKm: 42_000 },
    currentOdometerKm: 58_800,
    today: '2026-12-01',
  });

  it('leaves out items that do not apply', () => {
    expect(schedule.map((entry) => entry.itemId)).not.toContain('chain');
  });

  it('lists the most urgent first, then the soonest date', () => {
    expect(schedule.map((entry) => [entry.itemId, entry.status])).toEqual([
      ['oil', 'overdue'],
      ['brake-fluid', 'dueSoon'],
      ['coolant', 'ok'],
      ['tyres', 'ok'],
      ['air-filter', 'ok'],
    ]);
  });

  it('falls back to the baseline for items never serviced', () => {
    const coolant = schedule.find((entry) => entry.itemId === 'coolant');
    expect(coolant?.dueAtDate).toBe('2028-01-15');
  });
});
