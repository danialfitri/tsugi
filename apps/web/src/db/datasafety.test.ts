/**
 * Data safety: nobody's records may be lost silently. Covers upgrading stored data, hostile or
 * broken import files, a failed import part-way, and unit and date edge cases.
 */
import { CURRENT_SCHEMA_VERSION, parseExport } from '@tsugi/schema';
import Dexie from 'dexie';
import { describe, expect, it, vi } from 'vitest';
import { seedCar } from '../test/fixtures.ts';
import {
  formatDate,
  fromDisplayDistance,
  todayIso,
  toDisplayDistance,
  typedDistanceKm,
} from '../lib/format.ts';
import { exportAll, importAll } from './backup.ts';
import { TsugiDb, db } from './db.ts';

const now = new Date('2026-12-22T05:00:00Z');

describe('stored data from earlier versions', () => {
  it('keeps every row when a version 1 database is opened by this version', async () => {
    const name = 'tsugi-upgrade-test';
    const old = new Dexie(name);
    old.version(1).stores({
      vehicles: 'id',
      serviceItems: 'id, vehicleId',
      serviceRecords: 'id, vehicleId, itemId',
      odometerReadings: 'id, vehicleId',
      settings: 'key',
    });
    await old.open();
    await old.table('vehicles').add({
      id: 'v1',
      type: 'car',
      make: 'Example Motors',
      model: 'Hatch',
      year: 2010,
      baseline: { date: '2020-01-01', odometerKm: 1 },
    });
    await old.table('serviceRecords').add({
      id: 'r1',
      vehicleId: 'v1',
      itemId: 'i1',
      date: '2021-01-01',
      odometerKm: 5,
      notes: '',
      attachments: [],
    });
    await old
      .table('settings')
      .put({ key: 'app', distanceUnit: 'mi', currency: 'MYR', pressureUnit: 'psi' });
    old.close();

    const current = new TsugiDb(name);
    await current.open();
    expect(current.verno).toBe(2);
    expect(await current.vehicles.get('v1')).toMatchObject({ make: 'Example Motors' });
    expect(await current.serviceRecords.count()).toBe(1);
    expect(await current.settings.get('app')).toMatchObject({ distanceUnit: 'mi' });
    expect(await current.issues.count()).toBe(0);
    current.close();
    await Dexie.delete(name);
  });
});

describe('import files', () => {
  async function seededExport() {
    await seedCar();
    return JSON.stringify(
      await exportAll({ includePrivateDetails: true, includePhotos: true, now }),
    );
  }

  it('reads a file saved with a byte-order mark (as some Windows editors do)', async () => {
    const json = await seededExport();
    expect(parseExport(`\uFEFF${json}`).ok).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['truncated', '{"schemaVersion": 2, "exportedAt": "2026-12-'],
    ['not an object', '[1, 2, 3]'],
    ['null', 'null'],
    ['a number', '42'],
    ['wrong types', '{"schemaVersion": 2, "exportedAt": 5, "data": {"vehicles": "lots"}}'],
    ['from a newer app', `{"schemaVersion": ${CURRENT_SCHEMA_VERSION + 1}, "data": {}}`],
    [
      'schema version as text',
      '{"schemaVersion": "2", "exportedAt": "2026-12-22T05:00:00Z", "data": {}}',
    ],
  ])('rejects a %s file and leaves the stored data alone', async (_name, text) => {
    await seedCar();
    const result = await importAll(text);
    expect(result.ok).toBe(false);
    expect(await db.vehicles.count()).toBe(1);
  });

  it('ignores prototype-pollution keys and never copies them onto objects', async () => {
    const envelope = JSON.parse(await seededExport()) as {
      data: { vehicles: Record<string, unknown>[] };
    };
    const hostile = JSON.stringify(envelope).replace(
      '"make":',
      '"__proto__": {"polluted": true}, "constructor": {"prototype": {"polluted": true}}, "make":',
    );
    await importAll(hostile);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    const stored = await db.vehicles.toArray();
    for (const v of stored) expect(Object.getPrototypeOf(v)).toBe(Object.prototype);
  });

  it('rejects over-long text instead of storing it', async () => {
    const envelope = JSON.parse(await seededExport()) as { data: { vehicles: { make: string }[] } };
    const first = envelope.data.vehicles[0];
    if (first) first.make = 'x'.repeat(1_000_000);
    const result = await importAll(JSON.stringify(envelope));
    expect(result.ok).toBe(false);
    expect((await db.vehicles.toArray())[0]?.make).toBe('Example Motors');
  });

  it('keeps the old data when storage fails part-way through an import', async () => {
    const json = await seededExport();
    await db.issues.add({
      id: 'keep',
      vehicleId: 'car-1',
      title: 'Keep me',
      symptoms: 'x',
      conditions: [],
      tried: '',
      notes: '',
      dtcCodes: [],
      timeline: [],
      status: 'open',
      createdAt: '2026-12-01T08:00:00Z',
      photos: [],
    });
    vi.spyOn(db.issues, 'bulkAdd').mockRejectedValue(new Error('QuotaExceededError'));
    await expect(importAll(json)).rejects.toThrow('QuotaExceededError');
    expect(await db.issues.get('keep')).toBeDefined();
    expect(await db.vehicles.count()).toBe(1);
  });

  it('stays valid JSON and imports again after a round trip with awkward text', async () => {
    await seedCar({
      make: 'Ünïcödé "quotes" \\ back\nslash 🚗',
      model: '</script><script>alert(1)</script>',
    });
    const json = JSON.stringify(
      await exportAll({ includePrivateDetails: true, includePhotos: true, now }),
    );
    await db.vehicles.clear();
    expect((await importAll(json)).ok).toBe(true);
    expect((await db.vehicles.toArray())[0]?.model).toBe('</script><script>alert(1)</script>');
  });
});

describe('units and dates', () => {
  it('shows an unchanged mileage reading as the same number, again and again', () => {
    for (const miles of [0, 1, 7, 62_137, 99_999, 123_457]) {
      let km = fromDisplayDistance(miles, 'mi');
      for (let i = 0; i < 5; i++) km = typedDistanceKm(toDisplayDistance(km, 'mi'), km, 'mi');
      expect(toDisplayDistance(km, 'mi')).toBe(miles);
    }
  });

  it('uses the local calendar date, not the UTC date, for "today"', () => {
    // 23:30 local on 31 Dec is still 31 Dec, even where UTC has moved on to the new year.
    expect(todayIso(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
    expect(todayIso(new Date(2028, 1, 29, 0, 5))).toBe('2028-02-29');
  });

  it('shows stored dates as written, whatever the time zone', () => {
    expect(formatDate('2028-02-29')).toContain('29');
    expect(formatDate('2026-03-29')).toContain('29');
  });
});
