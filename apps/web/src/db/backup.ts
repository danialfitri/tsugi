import {
  type ExportEnvelope,
  type ExportedPhoto,
  type ValidationResult,
  createExport,
  parseExport,
} from '@tsugi/schema';
import { base64ToBytes, bytesToBase64 } from '../lib/base64.ts';
import { type PhotoRow, db } from './db.ts';

async function exportPhotos(): Promise<ExportedPhoto[]> {
  const rows = await db.photos.toArray();
  return rows.map(({ data, ...meta }) => ({
    ...meta,
    dataBase64: bytesToBase64(new Uint8Array(data)),
  }));
}

export interface ExportOptions {
  includePrivateDetails: boolean;
  includePhotos?: boolean;
  now: Date;
}

export async function exportAll(options: ExportOptions): Promise<ExportEnvelope> {
  const data = {
    vehicles: await db.vehicles.toArray(),
    serviceItems: await db.serviceItems.toArray(),
    serviceRecords: await db.serviceRecords.toArray(),
    odometerReadings: await db.odometerReadings.toArray(),
    registerEntries: await db.registerEntries.toArray(),
    weeklyChecks: await db.weeklyChecks.toArray(),
    issues: await db.issues.toArray(),
    photos: options.includePhotos ? await exportPhotos() : [],
  };
  return createExport(data, options);
}

function photoRows(photos: ExportedPhoto[]): PhotoRow[] {
  return photos.map(({ dataBase64, ...meta }) => ({
    ...meta,
    data: base64ToBytes(dataBase64).buffer as ArrayBuffer,
  }));
}

/**
 * Validates an export file (any supported version) and, if it is valid, replaces all vehicle
 * data with it. Settings are kept.
 */
export async function importAll(json: string): Promise<ValidationResult<ExportEnvelope>> {
  const result = parseExport(json);
  if (!result.ok) return result;
  const { data } = result.value;
  const tables = [db.vehicles, ...db.vehicleTables()];
  await db.transaction('rw', tables, async () => {
    for (const table of tables) await table.clear();
    await db.vehicles.bulkAdd(data.vehicles);
    await db.serviceItems.bulkAdd(data.serviceItems);
    await db.serviceRecords.bulkAdd(data.serviceRecords);
    await db.odometerReadings.bulkAdd(data.odometerReadings);
    await db.registerEntries.bulkAdd(data.registerEntries);
    await db.weeklyChecks.bulkAdd(data.weeklyChecks);
    await db.issues.bulkAdd(data.issues);
    await db.photos.bulkAdd(photoRows(data.photos));
  });
  return result;
}

export type ImportWarning = 'photos' | 'private';

/** What a valid file would remove from this device: photos, or plate and VIN, that it lacks. */
export async function importWarnings(envelope: ExportEnvelope): Promise<ImportWarning[]> {
  const { data } = envelope;
  const warnings: ImportWarning[] = [];
  if (data.photos.length === 0 && (await db.photos.count()) > 0) warnings.push('photos');
  const devicePrivate = (await db.vehicles.toArray()).some((v) => v.private);
  if (devicePrivate && !data.vehicles.some((v) => v.private)) warnings.push('private');
  return warnings;
}
