import { type LocalFileRef, ServiceRecord, type Vehicle, validate } from '@tsugi/schema';
import { fromDisplayDistance, newId, parseOptionalNumber } from '../../lib/format.ts';

export interface BackfillRow {
  key: string;
  itemId: string;
  date: string;
  odometer: string;
  cost: string;
  performedBy: string;
  photos: LocalFileRef[];
}

export function emptyRow(itemId: string, key: string = newId()): BackfillRow {
  return { key, itemId, date: '', odometer: '', cost: '', performedBy: '', photos: [] };
}

function isBlank(row: BackfillRow): boolean {
  return !row.date && !row.odometer.trim() && !row.cost.trim() && row.photos.length === 0;
}

function rowInput(row: BackfillRow, vehicle: Vehicle, currency: string): unknown {
  const odometer = parseOptionalNumber(row.odometer);
  const cost = parseOptionalNumber(row.cost);
  return {
    id: newId(),
    vehicleId: vehicle.id,
    itemId: row.itemId,
    date: row.date,
    odometerKm:
      odometer === undefined
        ? undefined
        : fromDisplayDistance(odometer, vehicle.odometerUnitPreference),
    ...(cost !== undefined && { cost, currency }),
    ...(row.performedBy.trim() && { performedBy: row.performedBy.trim() }),
    notes: '',
    attachments: row.photos,
  };
}

export interface BackfillResult {
  records: ServiceRecord[];
  errors: string[];
}

/**
 * Checks every filled-in row. Blank rows are skipped. Errors name the row number so the user
 * can find it in a long list.
 */
export function validateRows(
  rows: BackfillRow[],
  vehicle: Vehicle,
  currency: string,
): BackfillResult {
  const records: ServiceRecord[] = [];
  const errors: string[] = [];
  rows.forEach((row, index) => {
    if (isBlank(row)) return;
    const result = validate(ServiceRecord, rowInput(row, vehicle, currency));
    if (result.ok) records.push(result.value);
    else errors.push(...result.errors.map((e) => `Row ${index + 1}: ${e}`));
  });
  return { records, errors };
}
