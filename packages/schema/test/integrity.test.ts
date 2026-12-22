import { describe, expect, it } from 'vitest';
import { ExportData, Vehicle, checkIntegrity, createExport, parseExport } from '../src/index.ts';
import { serviceItemInput, serviceRecordInput, vehicleInput } from './fixtures.ts';

const now = new Date('2026-12-21T05:00:00.000Z');

function data(extra: Record<string, unknown> = {}): ExportData {
  return ExportData.parse({
    vehicles: [vehicleInput],
    serviceItems: [serviceItemInput],
    serviceRecords: [{ ...serviceRecordInput, performedBy: 'A. Mechanic' }],
    ...extra,
  });
}

describe('checkIntegrity', () => {
  it('accepts a consistent file', () => {
    expect(checkIntegrity(data())).toEqual([]);
  });

  it('reports duplicate ids and records that point nowhere', () => {
    const errors = checkIntegrity(
      data({
        vehicles: [vehicleInput, vehicleInput],
        serviceRecords: [{ ...serviceRecordInput, itemId: 'missing', vehicleId: 'gone' }],
      }),
    );
    expect(errors).toContain(`vehicles: the id ${vehicleInput.id} is used more than once`);
    expect(errors.some((e) => e.includes('vehicleId that is not in the file'))).toBe(true);
    expect(errors.some((e) => e.includes('itemId that is not in the file'))).toBe(true);
  });

  it('makes parseExport refuse an inconsistent file', () => {
    const envelope = createExport(data({ vehicles: [vehicleInput, vehicleInput] }), { now });
    const result = parseExport(JSON.stringify(envelope));
    expect(result.ok).toBe(false);
  });
});

describe('names in exports', () => {
  it('leaves out who did the work unless private details are included', () => {
    const plain = createExport(data(), { now });
    expect(plain.data.serviceRecords[0]?.performedBy).toBeUndefined();
    const full = createExport(data(), { now, includePrivateDetails: true });
    expect(full.data.serviceRecords[0]?.performedBy).toBe('A. Mechanic');
    expect(Vehicle.parse(full.data.vehicles[0]).id).toBe(vehicleInput.id);
  });
});
