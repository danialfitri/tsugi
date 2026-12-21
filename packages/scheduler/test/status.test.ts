import { describe, expect, it } from 'vitest';
import { OdometerWentBackwardsError, type StatusInput, computeStatus } from '../src/index.ts';

// Oil service every 10,000 km or 6 months. Last done 1 Jun 2026 at 48,500 km,
// so next due at 58,500 km or on 1 Dec 2026. The time window is 183 days, so
// "due soon" starts 18 days before (10% rounded) and 1,000 km before.
const base: StatusInput = {
  item: { intervalKm: 10_000, intervalMonths: 6 },
  lastService: { date: '2026-06-01', odometerKm: 48_500 },
  baseline: { date: '2026-01-15', odometerKm: 42_000 },
  currentOdometerKm: 50_000,
  today: '2026-07-01',
};

function statusAt(overrides: Partial<StatusInput>) {
  const result = computeStatus({ ...base, ...overrides });
  if (!result) throw new Error('expected a result');
  return result;
}

describe('computeStatus: ok and due soon', () => {
  it('is ok well before either limit and explains both', () => {
    expect(statusAt({})).toEqual({
      status: 'ok',
      dueAtKm: 58_500,
      dueAtDate: '2026-12-01',
      remainingKm: 8_500,
      remainingDays: 153,
      progress: expect.closeTo(1 - 153 / 183, 6),
      explanation: 'Due in 8,500 km or by 1 Dec 2026, whichever comes first',
    });
  });

  it('reports progress by whichever limit is closer', () => {
    expect(statusAt({ currentOdometerKm: 56_000 }).progress).toBeCloseTo(0.75);
    expect(statusAt({ currentOdometerKm: 58_500 }).progress).toBe(1);
    expect(statusAt({ currentOdometerKm: 59_500 }).progress).toBeCloseTo(1.1);
  });

  it('treats a zero interval as fully used', () => {
    const result = statusAt({ item: { intervalKm: 0 } });
    expect(result.progress).toBe(1);
  });

  it.each([
    [57_499, 'ok'],
    [57_500, 'dueSoon'],
    [57_600, 'dueSoon'],
  ])('at %i km the status is %s (distance boundary)', (km, expected) => {
    expect(statusAt({ currentOdometerKm: km }).status).toBe(expected);
  });

  it.each([
    ['2026-11-12', 'ok'],
    ['2026-11-13', 'dueSoon'],
    ['2026-11-30', 'dueSoon'],
  ])('on %s the status is %s (time boundary)', (today, expected) => {
    expect(statusAt({ today }).status).toBe(expected);
  });

  it('says "Due now" on the exact due distance or date', () => {
    expect(statusAt({ currentOdometerKm: 58_500 })).toMatchObject({
      status: 'dueSoon',
      explanation: 'Due now',
    });
    expect(statusAt({ today: '2026-12-01' })).toMatchObject({
      status: 'dueSoon',
      explanation: 'Due now',
    });
  });

  it('honours custom thresholds', () => {
    expect(statusAt({ currentOdometerKm: 57_000 }).status).toBe('ok');
    const wider = { fraction: 0.2, maxKm: 2000 };
    expect(statusAt({ currentOdometerKm: 57_000, thresholds: wider }).status).toBe('dueSoon');
    // Raising only the cap changes nothing: 10% of 10,000 km is still the smaller limit.
    const capOnly = statusAt({ currentOdometerKm: 57_000, thresholds: { maxKm: 2000 } });
    expect(capOnly.status).toBe('ok');
  });
});

describe('computeStatus: overdue', () => {
  it('is overdue past the distance even when the date is far away', () => {
    expect(statusAt({ currentOdometerKm: 58_800 })).toMatchObject({
      status: 'overdue',
      remainingKm: -300,
      explanation: 'Overdue by 300 km',
    });
  });

  it('is overdue past the date even when the distance is far away', () => {
    expect(statusAt({ today: '2026-12-05' })).toMatchObject({
      status: 'overdue',
      remainingDays: -4,
      explanation: 'Overdue since 1 Dec 2026',
    });
  });

  it('mentions both limits when both are passed', () => {
    const result = statusAt({ today: '2026-12-05', currentOdometerKm: 58_800 });
    expect(result.explanation).toBe('Overdue by 300 km and since 1 Dec 2026');
  });
});

describe('computeStatus: special cases', () => {
  it('uses the vehicle baseline when the item was never serviced', () => {
    const { lastService: _unused, ...neverServiced } = base;
    expect(computeStatus(neverServiced)).toMatchObject({
      dueAtKm: 52_000,
      dueAtDate: '2026-07-15',
      status: 'dueSoon',
    });
  });

  it('returns null for items that do not apply to this vehicle', () => {
    expect(computeStatus({ ...base, item: { ...base.item, applicable: false } })).toBeNull();
  });

  it('refuses an odometer reading lower than the last service', () => {
    expect(() => statusAt({ currentOdometerKm: 48_000 })).toThrow(OdometerWentBackwardsError);
    expect(() => statusAt({ currentOdometerKm: 48_000 })).toThrow(/48000 km is lower than/);
  });

  it('handles distance-only items', () => {
    const result = statusAt({ item: { intervalKm: 40_000 } });
    expect(result).toMatchObject({ dueAtKm: 88_500, explanation: 'Due in 38,500 km' });
    expect(result.dueAtDate).toBeUndefined();
    expect(result.remainingDays).toBeUndefined();
  });

  it('handles time-only items', () => {
    const result = statusAt({ item: { intervalMonths: 24 } });
    expect(result).toMatchObject({ dueAtDate: '2028-06-01', explanation: 'Due by 1 Jun 2028' });
    expect(result.dueAtKm).toBeUndefined();
  });

  it('explains distances in miles when asked', () => {
    const result = statusAt({
      item: { intervalKm: 16_093.44 },
      lastService: { date: '2026-06-01', odometerKm: 0 },
      currentOdometerKm: 14_484.096,
      distanceUnit: 'mi',
    });
    expect(result.explanation).toBe('Due in 1,000 mi');
  });

  it('carries a 29 Feb service to 28 Feb the next year', () => {
    const result = statusAt({
      item: { intervalMonths: 12 },
      lastService: { date: '2028-02-29', odometerKm: 60_000 },
      currentOdometerKm: 61_000,
      today: '2028-03-01',
    });
    expect(result.dueAtDate).toBe('2029-02-28');
  });
});
