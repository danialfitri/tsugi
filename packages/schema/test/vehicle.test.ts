import { describe, expect, it } from 'vitest';
import { ServiceItem, Vehicle, validate, withoutPrivateDetails } from '../src/index.ts';
import { vehicleInput } from './fixtures.ts';

describe('Vehicle', () => {
  it('accepts a minimal vehicle and fills defaults', () => {
    const vehicle = Vehicle.parse(vehicleInput);
    expect(vehicle.odometerUnitPreference).toBe('km');
    expect(vehicle.engine).toBe('');
    expect(vehicle.fuel).toBe('');
    expect(vehicle.private).toEqual({});
  });

  it('accepts a motorcycle with miles and private details', () => {
    const vehicle = Vehicle.parse({
      ...vehicleInput,
      type: 'motorcycle',
      odometerUnitPreference: 'mi',
      private: { plate: 'TEST 123', vin: 'TEST0000000000001' },
    });
    expect(vehicle.type).toBe('motorcycle');
    expect(vehicle.private.plate).toBe('TEST 123');
  });

  it.each([
    ['unknown type', { type: 'truck' }],
    ['empty make', { make: '  ' }],
    ['year before cars existed', { year: 1800 }],
    ['fractional year', { year: 2019.5 }],
    ['negative baseline odometer', { baseline: { date: '2026-01-15', odometerKm: -1 } }],
    ['impossible baseline date', { baseline: { date: '2026-02-30', odometerKm: 0 } }],
    ['VIN longer than 17 characters', { private: { vin: 'TEST00000000000012' } }],
    ['unknown distance unit', { odometerUnitPreference: 'miles' }],
  ])('rejects %s', (_label, override) => {
    expect(Vehicle.safeParse({ ...vehicleInput, ...override }).success).toBe(false);
  });

  it('removes private details without changing anything else', () => {
    const vehicle = Vehicle.parse({ ...vehicleInput, private: { plate: 'TEST 1' } });
    const cleaned = withoutPrivateDetails(vehicle);
    expect(cleaned.private).toEqual({});
    expect(cleaned.make).toBe(vehicle.make);
    expect(vehicle.private.plate).toBe('TEST 1');
  });
});

describe('plain error messages', () => {
  it('says what to do instead of quoting the validator', () => {
    const result = validate(Vehicle, {
      ...vehicleInput,
      make: 'x'.repeat(61),
      model: '  ',
      year: 1800,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain('make: Keep this to 60 characters or fewer');
    expect(result.errors).toContain('model: This is required');
    expect(result.errors.some((e) => e.startsWith('year: Must be'))).toBe(true);
  });
});

describe('plain error messages for limits that exclude the value', () => {
  it('says "more than 0" when 0 itself is not allowed', () => {
    const result = validate(ServiceItem, {
      id: 'i',
      vehicleId: 'v',
      name: 'Oil',
      category: 'engine',
      intervalKm: 0,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toContain('intervalKm: Must be more than 0');
  });
});
