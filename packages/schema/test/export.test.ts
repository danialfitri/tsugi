import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CURRENT_SCHEMA_VERSION,
  ExportData,
  ExportEnvelopeV1,
  ExportedPhoto,
  Vehicle,
  createExport,
  migrateV1,
  parseExport,
  validate,
} from '../src/index.ts';
import { serviceItemInput, vehicleInput } from './fixtures.ts';

const now = new Date('2026-12-21T05:00:00.000Z');

function sampleData(): ExportData {
  const vehicle = Vehicle.parse({ ...vehicleInput, private: { plate: 'TEST 1' } });
  return ExportData.parse({ vehicles: [vehicle], serviceItems: [serviceItemInput] });
}

describe('createExport', () => {
  it('wraps data in a versioned envelope with the given time', () => {
    const envelope = createExport(sampleData(), { now });
    expect(envelope.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(envelope.exportedAt).toBe('2026-12-21T05:00:00.000Z');
    expect(envelope.data.serviceItems).toHaveLength(1);
  });

  it('drops plate and VIN unless asked to keep them', () => {
    expect(createExport(sampleData(), { now }).data.vehicles[0]?.private).toEqual({});
    const kept = createExport(sampleData(), { now, includePrivateDetails: true });
    expect(kept.data.vehicles[0]?.private.plate).toBe('TEST 1');
  });
});

describe('parseExport', () => {
  it('round-trips an export', () => {
    const json = JSON.stringify(createExport(sampleData(), { now }));
    const result = parseExport(json);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.data.vehicles[0]?.make).toBe('Example Motors');
  });

  it('fills missing collections with empty lists', () => {
    const json = JSON.stringify({ schemaVersion: 2, exportedAt: now.toISOString(), data: {} });
    const result = parseExport(json);
    expect(result.ok && result.value.data.issues).toEqual([]);
  });

  it('reports broken JSON without throwing', () => {
    expect(parseExport('{not json')).toEqual({ ok: false, errors: ['The file is not valid JSON'] });
  });

  it('asks for an app update when the file is from a newer version', () => {
    const json = JSON.stringify({ schemaVersion: 99, exportedAt: now.toISOString(), data: {} });
    const result = parseExport(json);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toMatch(/^schemaVersion: .*newer version/);
  });

  it('rejects a missing schema version with a readable path', () => {
    const result = parseExport(JSON.stringify({ exportedAt: now.toISOString(), data: {} }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toMatch(/^schemaVersion: /);
  });
});

describe('validate', () => {
  it('returns errors without a path for top-level problems', () => {
    const result = validate(Vehicle, 'not an object');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toMatch(/^Invalid input/);
  });
});

describe('older export files', () => {
  const v1Text = readFileSync(new URL('./data/export-v1.json', import.meta.url), 'utf8');

  it('upgrades a version 1 file and moves fluids into the register', () => {
    const result = parseExport(v1Text);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.schemaVersion).toBe(2);
    expect(result.value.data.registerEntries).toEqual([
      expect.objectContaining({
        id: 'f1',
        category: 'engine-oil',
        spec: '5W-30 API SP',
        quantity: 3.5,
        unit: 'litres',
        manualValue: '3.5 L with filter',
      }),
    ]);
    expect(result.value.data.issues[0]).toMatchObject({ conditions: [], tried: '', timeline: [] });
    expect(result.value.data.photos).toEqual([]);
  });

  it('upgrades a fluid without optional fields', () => {
    const raw = JSON.parse(v1Text) as { data: { fluidEntries: Record<string, unknown>[] } };
    const [fluid] = raw.data.fluidEntries;
    delete fluid?.viscosity;
    delete fluid?.manualValue;
    const result = migrateV1(ExportEnvelopeV1.parse(raw));
    expect(result.data.registerEntries[0]?.spec).toBe('API SP');
    expect(result.data.registerEntries[0]).not.toHaveProperty('manualValue');
  });

  it('reports problems in a broken version 1 file', () => {
    const raw = JSON.parse(v1Text) as { data: { vehicles: unknown[] } };
    raw.data.vehicles = [{ id: 'x' }];
    const result = parseExport(JSON.stringify(raw));
    expect(result.ok).toBe(false);
  });
});

describe('createExport photos', () => {
  const photo = {
    id: 'p1',
    vehicleId: 'v1',
    name: 'receipt.jpg',
    mimeType: 'image/jpeg',
    width: 10,
    height: 10,
    bytes: 4,
    createdAt: '2026-12-01T08:30:00Z',
    dataBase64: 'AAAA',
  };

  it('leaves photos out unless asked to keep them', () => {
    const data = ExportData.parse({ photos: [photo] });
    expect(createExport(data, { now }).data.photos).toEqual([]);
    expect(createExport(data, { now, includePhotos: true }).data.photos).toHaveLength(1);
  });

  it('rejects photo data that is not base64', () => {
    expect(ExportedPhoto.safeParse({ ...photo, dataBase64: 'not base64!' }).success).toBe(false);
  });
});

describe('byte-order mark', () => {
  it('accepts an export file that starts with a byte-order mark', () => {
    const json = JSON.stringify({ schemaVersion: 2, exportedAt: '2026-12-22T05:00:00Z', data: {} });
    expect(parseExport(`\uFEFF${json}`).ok).toBe(true);
  });
});
