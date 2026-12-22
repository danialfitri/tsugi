import { OdometerWentBackwardsError } from '@tsugi/scheduler';
import { describe, expect, it } from 'vitest';
import { todayIso } from '../lib/format.ts';
import { seedCar } from '../test/fixtures.ts';
import { db } from './db.ts';
import {
  InputError,
  addOdometerReading,
  addServiceRecord,
  currentOdometerKm,
  deleteVehicle,
  exportAll,
  getSettings,
  importAll,
  saveSettings,
  setItemApplicable,
  updateItemIntervals,
} from './repo.ts';

describe('vehicles', () => {
  it('adds a vehicle with the generic starting schedule', async () => {
    await seedCar();
    const items = await db.serviceItems.where('vehicleId').equals('car-1').toArray();
    expect(items.length).toBeGreaterThan(10);
    expect(items.every((item) => item.genericDefault)).toBe(true);
  });

  it('rejects invalid input with readable errors', async () => {
    await expect(seedCar({ make: '' })).rejects.toBeInstanceOf(InputError);
  });

  it('deletes a vehicle and everything recorded for it', async () => {
    await seedCar();
    await addOdometerReading({
      id: 'o1',
      vehicleId: 'car-1',
      date: todayIso(),
      odometerKm: 41_000,
    });
    await deleteVehicle('car-1');
    expect(await db.vehicles.count()).toBe(0);
    expect(await db.serviceItems.count()).toBe(0);
    expect(await db.odometerReadings.count()).toBe(0);
  });
});

describe('odometer and services', () => {
  it('tracks the highest known odometer reading', async () => {
    await seedCar();
    await addServiceRecord({
      id: 'r1',
      vehicleId: 'car-1',
      itemId: 'car-1:engine-oil',
      date: todayIso(),
      odometerKm: 45_000,
    });
    expect(await currentOdometerKm('car-1')).toBe(45_000);
  });

  it('refuses an odometer reading lower than the latest', async () => {
    await seedCar();
    const lower = { id: 'o1', vehicleId: 'car-1', date: todayIso(), odometerKm: 39_000 };
    await expect(addOdometerReading(lower)).rejects.toBeInstanceOf(OdometerWentBackwardsError);
  });

  it('fails clearly for an unknown vehicle', async () => {
    await expect(currentOdometerKm('nope')).rejects.toThrow(/Unknown vehicle/);
  });
});

describe('service items', () => {
  it('updates intervals and marks the item as customised', async () => {
    await seedCar();
    await updateItemIntervals('car-1:engine-oil', { intervalKm: 7500, intervalMonths: undefined });
    const item = await db.serviceItems.get('car-1:engine-oil');
    expect(item).toMatchObject({ intervalKm: 7500, genericDefault: false });
    expect(item?.intervalMonths).toBeUndefined();
  });

  it('requires at least one interval', async () => {
    await seedCar();
    await expect(updateItemIntervals('car-1:engine-oil', {})).rejects.toBeInstanceOf(InputError);
    await expect(updateItemIntervals('missing', { intervalKm: 1 })).rejects.toThrow(/Unknown/);
  });

  it('marks items not applicable and back', async () => {
    await seedCar();
    await setItemApplicable('car-1:wipers', false);
    expect((await db.serviceItems.get('car-1:wipers'))?.applicable).toBe(false);
  });
});

describe('settings', () => {
  it('starts with defaults and saves changes', async () => {
    expect(await getSettings()).toEqual({
      distanceUnit: 'km',
      currency: 'USD',
      pressureUnit: 'psi',
    });
    await saveSettings({ currency: 'MYR' });
    expect(await getSettings()).toEqual({
      distanceUnit: 'km',
      currency: 'MYR',
      pressureUnit: 'psi',
    });
    await expect(saveSettings({ currency: 'nope' })).rejects.toBeInstanceOf(InputError);
  });
});

describe('export and import', () => {
  const now = new Date('2026-12-21T05:00:00Z');

  it('leaves plate and VIN out unless asked', async () => {
    await seedCar();
    const plain = await exportAll({ includePrivateDetails: false, now });
    expect(plain.data.vehicles[0]?.private).toEqual({});
    const full = await exportAll({ includePrivateDetails: true, now });
    expect(full.data.vehicles[0]?.private.plate).toBe('TEST 1');
  });

  it('round-trips through a JSON file, replacing what was there', async () => {
    await seedCar();
    const json = JSON.stringify(await exportAll({ includePrivateDetails: false, now }));
    await deleteVehicle('car-1');
    await seedCar({ id: 'other' });
    const result = await importAll(json);
    expect(result.ok).toBe(true);
    expect((await db.vehicles.toArray()).map((v) => v.id)).toEqual(['car-1']);
    expect(await db.serviceItems.where('vehicleId').equals('car-1').count()).toBeGreaterThan(10);
  });

  it('rejects a broken file without touching existing data', async () => {
    await seedCar();
    const result = await importAll('{"schemaVersion": 99}');
    expect(result.ok).toBe(false);
    expect(await db.vehicles.count()).toBe(1);
  });
});
