import { describe, expect, it } from 'vitest';
import {
  CURRENT_SCHEMA_VERSION,
  ExportData,
  Vehicle,
  createExport,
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
    const json = JSON.stringify({ schemaVersion: 1, exportedAt: now.toISOString(), data: {} });
    const result = parseExport(json);
    expect(result.ok && result.value.data.issues).toEqual([]);
  });

  it('reports broken JSON without throwing', () => {
    expect(parseExport('{not json')).toEqual({ ok: false, errors: ['The file is not valid JSON'] });
  });

  it('rejects an unknown schema version with a readable path', () => {
    const json = JSON.stringify({ schemaVersion: 99, exportedAt: now.toISOString(), data: {} });
    const result = parseExport(json);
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
