import { describe, expect, it } from 'vitest';
import { latestOdometerKm } from '../src/index.ts';

describe('latestOdometerKm', () => {
  it('uses the baseline when nothing else is known', () => {
    expect(latestOdometerKm({ odometerKm: 42_000 })).toBe(42_000);
    expect(latestOdometerKm({ odometerKm: 42_000 }, [], [])).toBe(42_000);
  });

  it('takes the highest reading from every source', () => {
    const readings = [{ odometerKm: 50_000 }, { odometerKm: 51_200 }];
    const records = [{ odometerKm: 48_500 }, { odometerKm: 52_000 }];
    expect(latestOdometerKm({ odometerKm: 42_000 }, readings, records)).toBe(52_000);
  });
});
