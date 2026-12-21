import { addMonths } from '@tsugi/scheduler';
import { addVehicle } from '../db/repo.ts';
import { todayIso } from '../lib/format.ts';

/** Adds a made-up car whose tracking started two years ago, so most items are overdue. */
export async function seedCar(overrides: Record<string, unknown> = {}) {
  return addVehicle({
    id: 'car-1',
    type: 'car',
    make: 'Example Motors',
    model: 'Hatch',
    year: 2020,
    baseline: { date: addMonths(todayIso(), -24), odometerKm: 40_000 },
    private: { plate: 'TEST 1', vin: 'TEST0000000000001' },
    ...overrides,
  });
}
